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

// MARK: - Embedded Loopback HTTP Server (127.0.0.1 only, zero firewall prompt)

final class EmbeddedHTTPServer {
    private let webRootURL: URL
    private var listenFD: Int32 = -1
    private(set) var port: UInt16 = 0
    private let queue = DispatchQueue(label: "com.jkcp.dot.http", qos: .userInitiated)

    init(webRootURL: URL) {
        self.webRootURL = webRootURL
    }

    func start() -> Bool {
        let candidatePorts: [UInt16] = [18910, 18911, 18912, 0]
        for candidate in candidatePorts {
            let fd = Darwin.socket(AF_INET, SOCK_STREAM, 0)
            if fd < 0 { continue }

            var reuse: Int32 = 1
            setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &reuse, socklen_t(MemoryLayout<Int32>.size))

            var addr = sockaddr_in()
            addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
            addr.sin_family = sa_family_t(AF_INET)
            addr.sin_port = candidate.bigEndian
            addr.sin_addr = in_addr(s_addr: inet_addr("127.0.0.1"))

            let bindRes = withUnsafePointer(to: &addr) {
                $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                    Darwin.bind(fd, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
                }
            }
            if bindRes == 0 && Darwin.listen(fd, 16) == 0 {
                var boundAddr = sockaddr_in()
                var len = socklen_t(MemoryLayout<sockaddr_in>.size)
                withUnsafeMutablePointer(to: &boundAddr) {
                    $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                        _ = getsockname(fd, $0, &len)
                    }
                }
                self.listenFD = fd
                self.port = UInt16(bigEndian: boundAddr.sin_port)
                acceptLoop()
                return true
            }
            Darwin.close(fd)
        }
        return false
    }

    private func acceptLoop() {
        queue.async { [weak self] in
            guard let self else { return }
            while self.listenFD >= 0 {
                var clientAddr = sockaddr_in()
                var len = socklen_t(MemoryLayout<sockaddr_in>.size)
                let clientFD = withUnsafeMutablePointer(to: &clientAddr) {
                    $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
                        Darwin.accept(self.listenFD, $0, &len)
                    }
                }
                if clientFD < 0 { continue }
                DispatchQueue.global(qos: .userInitiated).async {
                    self.handleClient(clientFD)
                }
            }
        }
    }

    private func handleClient(_ fd: Int32) {
        defer { Darwin.close(fd) }
        var buf = [UInt8](repeating: 0, count: 4096)
        let n = Darwin.read(fd, &buf, buf.count)
        guard n > 0, let reqStr = String(bytes: buf[0..<n], encoding: .utf8) else { return }

        let firstLine = reqStr.split(separator: "\r\n", maxSplits: 1).first ?? ""
        let parts = firstLine.split(separator: " ")
        var rawPath = parts.count >= 2 ? String(parts[1]) : "/"
        if let qIdx = rawPath.firstIndex(of: "?") {
            rawPath = String(rawPath[..<qIdx])
        }
        if rawPath.isEmpty || rawPath == "/" {
            rawPath = "/index.html"
        }

        let fileName = (rawPath as NSString).lastPathComponent
        let fileURL = webRootURL.appendingPathComponent(fileName)

        guard FileManager.default.fileExists(atPath: fileURL.path),
              let data = try? Data(contentsOf: fileURL) else {
            let notFound = "HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot Found"
            _ = notFound.withCString { Darwin.write(fd, $0, strlen($0)) }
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

        let header = "HTTP/1.1 200 OK\r\nContent-Type: \(mimeType)\r\nContent-Length: \(data.count)\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n"
        var response = Data(header.utf8)
        response.append(data)
        response.withUnsafeBytes { rawBuf in
            guard let base = rawBuf.baseAddress else { return }
            var sent = 0
            while sent < response.count {
                let w = Darwin.write(fd, base.advanced(by: sent), response.count - sent)
                if w <= 0 { break }
                sent += w
            }
        }
    }

    func stop() {
        if listenFD >= 0 {
            Darwin.close(listenFD)
            listenFD = -1
        }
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
    private var localServer: EmbeddedHTTPServer?
    private var panel: FloatingPanel!
    private var webView: DraggableWebView!
    private var statusItem: NSStatusItem!

    private var isWidgetVisible = true
    private var partnerOnline = false
    private var hasUnread = false
    private var isConnected = false
    private var transportLabel = "连接中"
    private var footerStats = ""
    private var currentURLString = ""

    func applicationDidFinishLaunching(_ notification: Notification) {
        if let webDir = Bundle.main.resourceURL?.appendingPathComponent("web"),
           FileManager.default.fileExists(atPath: webDir.path) {
            let server = EmbeddedHTTPServer(webRootURL: webDir)
            if server.start() {
                localServer = server
            }
        }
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
            statusTitle = "状态：\(transportLabel)…"
        } else {
            let presence = partnerOnline ? "TA 在线" : "TA 离开中"
            if !footerStats.isEmpty {
                statusTitle = "\(presence) · \(footerStats)"
            } else {
                statusTitle = "已连云端 · \(presence)"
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

    private func resolveTargetURL(_ rawString: String) -> URL? {
        let trimmed = rawString.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }

        // Translate standalone dot://local/... (or bare #room=...) to our embedded 127.0.0.1 HTTP server
        if trimmed.hasPrefix("dot://") || trimmed.hasPrefix("#") || trimmed.hasPrefix("room=") {
            guard let port = localServer?.port, port > 0 else { return nil }
            let fragment: String
            if let hashIdx = trimmed.firstIndex(of: "#") {
                fragment = String(trimmed[trimmed.index(after: hashIdx)...])
            } else if trimmed.hasPrefix("room=") {
                fragment = trimmed
            } else {
                fragment = ""
            }
            let finalStr = fragment.isEmpty
                ? "http://127.0.0.1:\(port)/index.html"
                : "http://127.0.0.1:\(port)/index.html#\(fragment)"
            return URL(string: finalStr)
        }

        return URL(string: trimmed)
    }

    private func loadURL(_ rawString: String) {
        guard let url = resolveTargetURL(rawString) else { return }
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
        transportLabel = (body["transport"] as? String) ?? "连接中"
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
        webView.evaluateJavaScript("window.dotBeforeQuit?.();") { [weak self] _, _ in
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) {
                self?.localServer?.stop()
                NSApp.terminate(nil)
            }
        }
        // Fallback guarantee so Quit always exits even if WebView is busy
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak self] in
            self?.localServer?.stop()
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
