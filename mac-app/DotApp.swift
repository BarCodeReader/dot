import AppKit
import Carbon
import WebKit

// MARK: - Persistent Preferences

enum Prefs {
    static let urlKey = "DotWidgetURL"
    static let originXKey = "DotWindowOriginX"
    static let originYKey = "DotWindowOriginY"
    static let defaultDemoURL = "dot://local/index.html#room=mac_preview_01&role=a"

    static var savedURL: String? {
        get { UserDefaults.standard.string(forKey: urlKey) }
        set {
            if let v = newValue, !v.isEmpty {
                UserDefaults.standard.set(v, forKey: urlKey)
            } else {
                UserDefaults.standard.removeObject(forKey: urlKey)
            }
        }
    }

    static var savedOrigin: NSPoint? {
        get {
            guard UserDefaults.standard.object(forKey: originXKey) != nil,
                  UserDefaults.standard.object(forKey: originYKey) != nil else {
                return nil
            }
            return NSPoint(
                x: UserDefaults.standard.double(forKey: originXKey),
                y: UserDefaults.standard.double(forKey: originYKey)
            )
        }
        set {
            if let p = newValue {
                UserDefaults.standard.set(p.x, forKey: originXKey)
                UserDefaults.standard.set(p.y, forKey: originYKey)
            } else {
                UserDefaults.standard.removeObject(forKey: originXKey)
                UserDefaults.standard.removeObject(forKey: originYKey)
            }
        }
    }
}

// MARK: - Embedded Web Asset Scheme Handler (dot://local/...)

final class LocalAssetSchemeHandler: NSObject, WKURLSchemeHandler {
    private let webRootURL: URL

    init(webRootURL: URL) {
        self.webRootURL = webRootURL
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let reqURL = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(URLError(.badURL))
            return
        }

        var path = reqURL.path
        if path.isEmpty || path == "/" {
            path = "/index.html"
        }
        let cleanName = (path as NSString).lastPathComponent
        let fileURL = webRootURL.appendingPathComponent(cleanName)

        guard FileManager.default.fileExists(atPath: fileURL.path),
              let data = try? Data(contentsOf: fileURL) else {
            let notFound = HTTPURLResponse(
                url: reqURL,
                statusCode: 404,
                httpVersion: "HTTP/1.1",
                headerFields: ["Content-Type": "text/plain; charset=utf-8"]
            )!
            urlSchemeTask.didReceive(notFound)
            urlSchemeTask.didReceive(Data("Not Found".utf8))
            urlSchemeTask.didFinish()
            return
        }

        let mimeType: String
        switch fileURL.pathExtension.lowercased() {
        case "html": mimeType = "text/html; charset=utf-8"
        case "css":  mimeType = "text/css; charset=utf-8"
        case "js":   mimeType = "application/javascript; charset=utf-8"
        case "png":  mimeType = "image/png"
        case "svg":  mimeType = "image/svg+xml"
        default:     mimeType = "application/octet-stream"
        }

        let response = HTTPURLResponse(
            url: reqURL,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: [
                "Content-Type": mimeType,
                "Content-Length": "\(data.count)",
                "Cache-Control": "no-cache",
            ]
        )!
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Synchronous local file read; nothing to cancel
    }
}

// MARK: - Borderless Non-Activating Floating Panel

final class FloatingPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    init(frame: NSRect) {
        super.init(
            contentRect: frame,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        level = .floating
        collectionBehavior = [
            .canJoinAllSpaces,
            .fullScreenAuxiliary,
            .stationary,
            .ignoresCycle,
        ]
        isOpaque = false
        backgroundColor = .clear
        hasShadow = true
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        acceptsMouseMovedEvents = true
        ignoresMouseEvents = false
    }
}

// MARK: - Draggable & Inactive-Hover-Aware WebView

final class DraggableWebView: WKWebView {
    var buildMenu: (() -> NSMenu)?
    var onWindowMoved: ((NSPoint) -> Void)?

    private var dragStartScreenPoint: NSPoint?
    private var dragStartWindowOrigin: NSPoint?
    private var didDrag = false
    private var hoverTrackingArea: NSTrackingArea?
    private var lastInsideButton = false
    private var lastInsideWidget = false

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let existing = hoverTrackingArea {
            removeTrackingArea(existing)
        }
        let area = NSTrackingArea(
            rect: bounds,
            options: [.mouseEnteredAndExited, .mouseMoved, .activeAlways, .inVisibleRect],
            owner: self,
            userInfo: nil
        )
        addTrackingArea(area)
        hoverTrackingArea = area
    }

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool {
        return true
    }

    func syncHoverWithLiveCursor(force: Bool = false) {
        guard let win = window, win.isVisible else {
            if force || lastInsideButton || lastInsideWidget {
                lastInsideButton = false
                lastInsideWidget = false
                evaluateJavaScript("window.dotNativeHover?.(false, false);", completionHandler: nil)
            }
            return
        }
        let screenPt = NSEvent.mouseLocation
        let winPt = win.convertPoint(fromScreen: screenPt)
        let viewPt = convert(winPt, from: nil)
        let insideWidget = bounds.contains(viewPt)
        let btnCenter = NSPoint(x: bounds.midX, y: bounds.midY)
        let dist = hypot(viewPt.x - btnCenter.x, viewPt.y - btnCenter.y)
        let insideButton = insideWidget && dist <= 28.5

        if force || insideButton != lastInsideButton || insideWidget != lastInsideWidget {
            lastInsideButton = insideButton
            lastInsideWidget = insideWidget
            evaluateJavaScript("window.dotNativeHover?.(\(insideButton), \(insideWidget));", completionHandler: nil)
        }
    }

    override func mouseEntered(with event: NSEvent) {
        super.mouseEntered(with: event)
        syncHoverWithLiveCursor()
    }

    override func mouseMoved(with event: NSEvent) {
        super.mouseMoved(with: event)
        syncHoverWithLiveCursor()
    }

    override func mouseExited(with event: NSEvent) {
        super.mouseExited(with: event)
        syncHoverWithLiveCursor(force: true)
    }

    override func mouseDown(with event: NSEvent) {
        dragStartScreenPoint = NSEvent.mouseLocation
        dragStartWindowOrigin = window?.frame.origin
        didDrag = false
        super.mouseDown(with: event)
    }

    override func mouseDragged(with event: NSEvent) {
        guard let startScreen = dragStartScreenPoint,
              let startOrigin = dragStartWindowOrigin,
              let win = window else {
            return
        }
        let current = NSEvent.mouseLocation
        let dx = current.x - startScreen.x
        let dy = current.y - startScreen.y

        if !didDrag && hypot(dx, dy) > 4.0 {
            didDrag = true
            evaluateJavaScript("window.dotSuppressNextClick?.(400);", completionHandler: nil)
        }

        if didDrag {
            let nextOrigin = NSPoint(x: startOrigin.x + dx, y: startOrigin.y + dy)
            win.setFrameOrigin(nextOrigin)
        }
    }

    override func mouseUp(with event: NSEvent) {
        if didDrag {
            evaluateJavaScript("window.dotSuppressNextClick?.(260); document.activeElement?.blur();", completionHandler: nil)
            if let origin = window?.frame.origin {
                onWindowMoved?(origin)
            }
            // Reset press state without firing a click
            didDrag = false
            dragStartScreenPoint = nil
            dragStartWindowOrigin = nil
            return
        }
        dragStartScreenPoint = nil
        dragStartWindowOrigin = nil
        super.mouseUp(with: event)
    }

    override func rightMouseDown(with event: NSEvent) {
        if let menu = buildMenu?() {
            NSMenu.popUpContextMenu(menu, with: event, for: self)
        }
    }

    override func willOpenMenu(_ menu: NSMenu, with event: NSEvent) {
        menu.removeAllItems()
        guard let customMenu = buildMenu?() else { return }
        for item in customMenu.items {
            customMenu.removeItem(item)
            menu.addItem(item)
        }
    }
}

// MARK: - Global Hotkey (Control + Option + D)

private var globalHotKeyCallback: (() -> Void)?

private func hotKeyEventHandler(
    _ nextHandler: EventHandlerCallRef?,
    _ event: EventRef?,
    _ userData: UnsafeMutableRawPointer?
) -> OSStatus {
    DispatchQueue.main.async {
        globalHotKeyCallback?()
    }
    return noErr
}

// MARK: - App Delegate

final class DotAppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
    private let widgetSize = NSSize(width: 96, height: 96)
    private let showNotificationName = Notification.Name("com.jkcp.dot.showWidget")
    private var hotKeyRef: EventHotKeyRef?
    private var panel: FloatingPanel!
    private var webView: DraggableWebView!
    private var statusItem: NSStatusItem!

    private var isWidgetVisible = true
    private var partnerOnline = false
    private var hasUnread = false
    private var isConnected = false
    private var footerStats = ""
    private var currentURLString = ""

    func applicationDidFinishLaunching(_ notification: Notification) {
        setupEditMainMenu()
        setupStatusItem()
        setupFloatingPanel()
        registerGlobalHotKey()
        observeReopenNotification()

        if let cliURL = parseCLIURL() {
            currentURLString = cliURL
            loadURL(cliURL)
        } else if let saved = Prefs.savedURL, !saved.isEmpty {
            currentURLString = saved
            loadURL(saved)
        } else {
            // First launch: prompt user to paste their link (prefilled with default standalone URL)
            currentURLString = Prefs.defaultDemoURL
            loadURL(currentURLString)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { [weak self] in
                self?.promptForURL(isFirstRun: true)
            }
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        showWidget()
        return true
    }

    private func observeReopenNotification() {
        DistributedNotificationCenter.default().addObserver(
            self,
            selector: #selector(handleExternalShowRequest),
            name: showNotificationName,
            object: nil
        )
    }

    @objc private func handleExternalShowRequest() {
        showWidget()
    }

    private func registerGlobalHotKey() {
        globalHotKeyCallback = { [weak self] in
            self?.toggleWidgetVisibility()
        }
        var eventType = EventTypeSpec(
            eventClass: OSType(kEventClassKeyboard),
            eventKind: UInt32(kEventHotKeyPressed)
        )
        InstallEventHandler(
            GetApplicationEventTarget(),
            hotKeyEventHandler,
            1,
            &eventType,
            nil,
            nil
        )
        let hotKeyID = EventHotKeyID(signature: OSType(0x444F5421), id: 1) // 'DOT!'
        RegisterEventHotKey(
            UInt32(kVK_ANSI_D),
            UInt32(controlKey | optionKey),
            hotKeyID,
            GetApplicationEventTarget(),
            0,
            &hotKeyRef
        )
    }

    private func parseCLIURL() -> String? {
        let args = CommandLine.arguments
        if let idx = args.firstIndex(of: "--url"), idx + 1 < args.count {
            return args[idx + 1]
        }
        return nil
    }

    // Minimal Edit menu so Cmd+C / Cmd+V / Cmd+A work inside NSAlert text fields
    private func setupEditMainMenu() {
        let mainMenu = NSMenu()
        let editMenuItem = NSMenuItem()
        let editMenu = NSMenu(title: "Edit")
        editMenu.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        editMenu.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
        editMenu.addItem(.separator())
        editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editMenuItem.submenu = editMenu
        mainMenu.addItem(editMenuItem)
        NSApp.mainMenu = mainMenu
    }

    // MARK: - Menu Bar Icon (Boss Toggle + Live Status)

    private func setupStatusItem() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        guard let button = statusItem.button else { return }
        button.target = self
        button.action = #selector(handleStatusBarClick(_:))
        button.sendAction(on: [.leftMouseUp, .rightMouseUp])
        button.toolTip = "Dot：左键隐藏/显示浮窗 · 右键设置"
        updateStatusBarIcon()
    }

    private func updateStatusBarIcon() {
        guard let button = statusItem?.button else { return }
        let online = partnerOnline
        let unread = hasUnread
        let visible = isWidgetVisible

        let image = NSImage(size: NSSize(width: 18, height: 18), flipped: false) { _ in
            // Outer minimalist ring (adapts to Light/Dark menu bar via labelColor)
            let ringRect = NSRect(x: 3.0, y: 3.0, width: 12.0, height: 12.0)
            let ringPath = NSBezierPath(ovalIn: ringRect)
            ringPath.lineWidth = 1.35
            let ringAlpha: CGFloat = visible ? 0.88 : 0.42
            NSColor.labelColor.withAlphaComponent(ringAlpha).setStroke()
            ringPath.stroke()

            // Center online/offline dot
            let centerDot = NSRect(x: 7.2, y: 7.2, width: 3.6, height: 3.6)
            let centerColor: NSColor = online
                ? NSColor(calibratedRed: 0.41, green: 0.71, blue: 0.49, alpha: 1.0)
                : NSColor.labelColor.withAlphaComponent(0.32)
            centerColor.setFill()
            NSBezierPath(ovalIn: centerDot).fill()

            // Coral-red unread indicator dot on top-right
            if unread {
                let redDot = NSRect(x: 11.4, y: 11.4, width: 5.2, height: 5.2)
                NSColor(calibratedRed: 0.90, green: 0.36, blue: 0.36, alpha: 1.0).setFill()
                NSBezierPath(ovalIn: redDot).fill()
            }
            return true
        }
        image.isTemplate = false
        button.image = image
    }

    @objc private func handleStatusBarClick(_ sender: NSStatusBarButton) {
        guard let event = NSApp.currentEvent else {
            toggleWidgetVisibility()
            return
        }
        let isRightClick = event.type == .rightMouseUp
            || (event.type == .leftMouseUp && event.modifierFlags.contains(.control))

        if isRightClick {
            showMenu(fromStatusBar: sender)
        } else {
            toggleWidgetVisibility()
        }
    }

    private func buildContextMenu() -> NSMenu {
        let menu = NSMenu()

        // Live status summary header
        let statusTitle: String
        if !isConnected {
            statusTitle = "状态：连接中…"
        } else {
            let presence = partnerOnline ? "TA 在线" : "TA 离开中"
            if !footerStats.isEmpty {
                statusTitle = "\(presence) · \(footerStats)"
            } else {
                statusTitle = presence
            }
        }
        let statusHeader = NSMenuItem(title: statusTitle, action: nil, keyEquivalent: "")
        statusHeader.isEnabled = false
        menu.addItem(statusHeader)

        if hasUnread {
            let unreadNote = NSMenuItem(title: "● 收到一条新想念", action: #selector(showWidget), keyEquivalent: "")
            unreadNote.target = self
            menu.addItem(unreadNote)
        }

        menu.addItem(.separator())

        let toggleTitle = isWidgetVisible ? "隐藏浮窗（⌃⌥D 呼出/隐藏）" : "显示浮窗（⌃⌥D 呼出/隐藏）"
        let toggleItem = NSMenuItem(title: toggleTitle, action: #selector(toggleWidgetVisibility), keyEquivalent: "")
        toggleItem.target = self
        menu.addItem(toggleItem)

        let urlItem = NSMenuItem(title: "设置专属链接…", action: #selector(openURLSettings), keyEquivalent: "")
        urlItem.target = self
        menu.addItem(urlItem)

        let reloadItem = NSMenuItem(title: "重新加载", action: #selector(reloadWidget), keyEquivalent: "")
        reloadItem.target = self
        menu.addItem(reloadItem)

        let resetPosItem = NSMenuItem(title: "重置浮窗位置", action: #selector(resetWindowPosition), keyEquivalent: "")
        resetPosItem.target = self
        menu.addItem(resetPosItem)

        menu.addItem(.separator())

        let quitItem = NSMenuItem(title: "退出 Dot", action: #selector(quitApp), keyEquivalent: "q")
        quitItem.target = self
        menu.addItem(quitItem)

        return menu
    }

    private func showMenu(fromStatusBar button: NSStatusBarButton) {
        let menu = buildContextMenu()
        statusItem.menu = menu
        button.performClick(nil)
        statusItem.menu = nil
    }

    // MARK: - Floating Panel & WebView Setup

    private func defaultWindowOrigin() -> NSPoint {
        let visible = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        // Bottom-right corner with clean breathing margin
        return NSPoint(
            x: visible.maxX - widgetSize.width - 28,
            y: visible.minY + 36
        )
    }

    private func setupFloatingPanel() {
        let origin = Prefs.savedOrigin ?? defaultWindowOrigin()
        let frame = NSRect(origin: origin, size: widgetSize)
        panel = FloatingPanel(frame: frame)

        let container = NSView(frame: NSRect(origin: .zero, size: widgetSize))
        container.wantsLayer = true
        container.layer?.cornerRadius = 22
        container.layer?.masksToBounds = true
        container.layer?.backgroundColor = NSColor.clear.cgColor

        let config = WKWebViewConfiguration()
        if let webDir = Bundle.main.resourceURL?.appendingPathComponent("web"),
           FileManager.default.fileExists(atPath: webDir.path) {
            config.setURLSchemeHandler(LocalAssetSchemeHandler(webRootURL: webDir), forURLScheme: "dot")
        }
        let userContent = WKUserContentController()
        let injectFlag = WKUserScript(
            source: "window.__DOT_NATIVE_WIDGET__ = true;",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        userContent.addUserScript(injectFlag)
        userContent.add(self, name: "dotState")
        config.userContentController = userContent

        webView = DraggableWebView(frame: container.bounds, configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.navigationDelegate = self
        webView.setValue(false, forKey: "drawsBackground")

        webView.onWindowMoved = { origin in
            Prefs.savedOrigin = origin
        }
        webView.buildMenu = { [weak self] in
            self?.buildContextMenu() ?? NSMenu()
        }

        container.addSubview(webView)
        panel.contentView = container
        panel.orderFrontRegardless()
        isWidgetVisible = true
    }

    private func loadURL(_ rawString: String) {
        let trimmed = rawString.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: trimmed) else { return }
        var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        req.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
        webView.load(req)
    }

    // MARK: - JS -> Swift Bridge

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "dotState",
              let body = message.body as? [String: Any] else {
            return
        }
        hasUnread = (body["unread"] as? Bool) ?? false
        partnerOnline = (body["online"] as? Bool) ?? false
        isConnected = (body["connected"] as? Bool) ?? false
        footerStats = (body["stats"] as? String) ?? ""
        updateStatusBarIcon()
        webView.syncHoverWithLiveCursor()
    }

    // MARK: - Actions

    @objc private func toggleWidgetVisibility() {
        if isWidgetVisible {
            panel.orderOut(nil)
            isWidgetVisible = false
            webView.syncHoverWithLiveCursor(force: true)
        } else {
            panel.orderFrontRegardless()
            isWidgetVisible = true
            webView.syncHoverWithLiveCursor(force: true)
        }
        updateStatusBarIcon()
    }

    @objc private func showWidget() {
        if !isWidgetVisible {
            panel.orderFrontRegardless()
            isWidgetVisible = true
            updateStatusBarIcon()
            webView.syncHoverWithLiveCursor(force: true)
        }
    }

    @objc private func openURLSettings() {
        promptForURL(isFirstRun: false)
    }

    private func promptForURL(isFirstRun: Bool) {
        NSApp.activate(ignoringOtherApps: true)

        let alert = NSAlert()
        alert.messageText = isFirstRun ? "粘贴你的专属口令链接" : "更换专属口令链接"
        alert.informativeText = """
        请粘贴你们的专属链接（例如 dot://local/index.html#room=...&role=a 或 b）。
        • 按住浮窗任意位置可拖到屏幕角落
        • 按 Control + Option + D（⌃⌥D）随时一键隐藏/呼出浮窗
        • 右键浮窗可随时更换链接或退出；隐藏后双击 Dot.app 也可重新呼出
        """
        alert.alertStyle = .informational
        alert.addButton(withTitle: "保存并连接")
        alert.addButton(withTitle: isFirstRun ? "先用默认预览" : "取消")

        let input = NSTextField(frame: NSRect(x: 0, y: 0, width: 360, height: 26))
        input.placeholderString = "dot://local/index.html#room=...&role=a"
        input.stringValue = Prefs.savedURL ?? currentURLString
        input.usesSingleLineMode = true
        input.lineBreakMode = .byTruncatingHead
        alert.accessoryView = input

        alert.window.initialFirstResponder = input
        let response = alert.runModal()

        if response == .alertFirstButtonReturn {
            let value = input.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
            if !value.isEmpty {
                currentURLString = value
                Prefs.savedURL = value
                loadURL(value)
            }
        }
    }

    @objc private func reloadWidget() {
        if !currentURLString.isEmpty {
            loadURL(currentURLString)
        } else {
            webView.reload()
        }
    }

    @objc private func resetWindowPosition() {
        let origin = defaultWindowOrigin()
        Prefs.savedOrigin = origin
        panel.setFrameOrigin(origin)
        showWidget()
    }

    @objc private func quitApp() {
        webView.evaluateJavaScript("window.dotBeforeQuit?.();") { _, _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
                NSApp.terminate(nil)
            }
        }
        // Fallback guarantee so Quit always exits even if WebView is busy
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            NSApp.terminate(nil)
        }
    }
}

// MARK: - Entry Point

// Single-instance guard: re-opening Dot.app brings the hidden floating widget back
if let bundleId = Bundle.main.bundleIdentifier {
    let running = NSRunningApplication.runningApplications(withBundleIdentifier: bundleId)
        .filter { $0.processIdentifier != ProcessInfo.processInfo.processIdentifier }
    if !running.isEmpty {
        DistributedNotificationCenter.default().postNotificationName(
            Notification.Name("com.jkcp.dot.showWidget"),
            object: nil,
            userInfo: nil,
            deliverImmediately: true
        )
        exit(0)
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let delegate = DotAppDelegate()
app.delegate = delegate
app.run()
