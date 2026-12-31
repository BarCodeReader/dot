import AppKit
import Carbon
import WebKit

// MARK: - Persistent Preferences

enum Prefs {
    static let urlKey = "DotWidgetURL"
    static let themeKey = "DotWidgetTheme"
    static let moodKey = "DotWidgetMyMood"
    static let recvThemeAnimKey = "DotWidgetRecvThemeAnim"
    static let showPartnerMoodKey = "DotWidgetShowPartnerMood"
    static let cityKey = "DotWidgetMyCity"

    static var savedCity: String {
        get { UserDefaults.standard.string(forKey: cityKey) ?? "" }
        set { UserDefaults.standard.set(newValue, forKey: cityKey) }
    }

    static var showPartnerMood: Bool {
        get { UserDefaults.standard.object(forKey: showPartnerMoodKey) as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: showPartnerMoodKey) }
    }
    static let originXKey = "DotWindowOriginX"
    static let originYKey = "DotWindowOriginY"
    static let defaultDemoURL = "dot://local/index.html#room=mac_preview_01&role=a"
    static let updateBaseURL = "https://barcodereader.github.io/dot"

    static var savedTheme: String {
        get { UserDefaults.standard.string(forKey: themeKey) ?? "minimal" }
        set { UserDefaults.standard.set(newValue, forKey: themeKey) }
    }

    static var receiveThemeAnim: Bool {
        get { UserDefaults.standard.object(forKey: recvThemeAnimKey) as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: recvThemeAnimKey) }
    }

    static var savedMoodJSON: String? {
        get { UserDefaults.standard.string(forKey: moodKey) }
        set {
            if let v = newValue, !v.isEmpty {
                UserDefaults.standard.set(v, forKey: moodKey)
            } else {
                UserDefaults.standard.removeObject(forKey: moodKey)
            }
        }
    }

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

// MARK: - SemVer & Hot-Update Manifest

struct UpdateManifest: Codable {
    let version: String
    let files: [String]
    let notes: String?
    let appVersion: String?
    let appZip: String?
}

func compareSemVer(_ a: String, _ b: String) -> Int {
    let pa = a.split(separator: ".").map { Int($0) ?? 0 }
    let pb = b.split(separator: ".").map { Int($0) ?? 0 }
    let n = max(pa.count, pb.count)
    for i in 0..<n {
        let va = i < pa.count ? pa[i] : 0
        let vb = i < pb.count ? pb[i] : 0
        if va != vb { return va < vb ? -1 : 1 }
    }
    return 0
}

func readVersionFromDir(_ dir: URL) -> String {
    let url = dir.appendingPathComponent("version.json")
    guard let data = try? Data(contentsOf: url),
          let manifest = try? JSONDecoder().decode(UpdateManifest.self, from: data) else {
        return "1.0.0"
    }
    return manifest.version
}

// MARK: - Embedded Loopback HTTP Server (127.0.0.1 only, zero firewall prompt)

final class EmbeddedHTTPServer {
    private let bundleWebURL: URL
    private let overrideWebURL: URL
    private var useOverride: Bool = false
    private var listenFD: Int32 = -1
    private(set) var port: UInt16 = 0
    private let queue = DispatchQueue(label: "com.jkcp.dot.http", qos: .userInitiated)
    private let arenaLock = NSLock()

    init(bundleWebURL: URL, overrideWebURL: URL) {
        self.bundleWebURL = bundleWebURL
        self.overrideWebURL = overrideWebURL
        refreshActiveSource()
    }

    func refreshActiveSource() {
        let bundleVer = readVersionFromDir(bundleWebURL)
        let overrideVer = readVersionFromDir(overrideWebURL)
        useOverride = FileManager.default.fileExists(atPath: overrideWebURL.appendingPathComponent("index.html").path)
            && compareSemVer(overrideVer, bundleVer) > 0
    }

    var activeVersion: String {
        refreshActiveSource()
        return useOverride ? readVersionFromDir(overrideWebURL) : readVersionFromDir(bundleWebURL)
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

    private func sendHTTPResponse(_ fd: Int32, status: String, mimeType: String, body: Data) {
        let header = "HTTP/1.1 \(status)\r\nContent-Type: \(mimeType)\r\nContent-Length: \(body.count)\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n"
        var response = Data(header.utf8)
        response.append(body)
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

    private func handleArenaAPI(_ fd: Int32, method: String, query: String, body: Data) {
        var room = ""
        for pair in query.split(separator: "&") {
            let kv = pair.split(separator: "=", maxSplits: 1)
            if kv.count == 2 && kv[0] == "room" {
                room = String(kv[1]).removingPercentEncoding ?? String(kv[1])
            }
        }
        let safeRoom = String(room.unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) || $0 == "_" || $0 == "-" })
        guard !safeRoom.isEmpty else {
            sendHTTPResponse(fd, status: "400 Bad Request", mimeType: "application/json; charset=utf-8", body: Data("{\"events\":[]}".utf8))
            return
        }

        let dir = overrideWebURL.deletingLastPathComponent()
        let fileURL = dir.appendingPathComponent("arena_\(safeRoom).json")

        arenaLock.lock()
        defer { arenaLock.unlock() }

        if method == "POST" {
            var mergedById: [String: [String: Any]] = [:]
            if let existingData = try? Data(contentsOf: fileURL),
               let existingObj = try? JSONSerialization.jsonObject(with: existingData) as? [String: Any],
               let existingArr = existingObj["events"] as? [[String: Any]] {
                for item in existingArr {
                    if let id = item["id"] as? String { mergedById[id] = item }
                }
            }
            if let incomingObj = try? JSONSerialization.jsonObject(with: body) as? [String: Any],
               let incomingArr = incomingObj["events"] as? [[String: Any]] {
                for item in incomingArr {
                    if let id = item["id"] as? String { mergedById[id] = item }
                }
            }
            var sorted = Array(mergedById.values).sorted {
                let a = ($0["ts"] as? NSNumber)?.doubleValue ?? 0
                let b = ($1["ts"] as? NSNumber)?.doubleValue ?? 0
                return a < b
            }
            if sorted.count > 300 { sorted = Array(sorted.suffix(300)) }
            let outObj: [String: Any] = ["events": sorted]
            if let outData = try? JSONSerialization.data(withJSONObject: outObj) {
                try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
                try? outData.write(to: fileURL, options: .atomic)
                sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: outData)
                return
            }
            sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: Data("{\"events\":[]}".utf8))
            return
        }

        let data = (try? Data(contentsOf: fileURL)) ?? Data("{\"events\":[]}".utf8)
        sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: data)
    }

    private func handleSpecialEventsAPI(_ fd: Int32, method: String, query: String, body: Data) {
        var room = "default"
        var viewer = ""
        for pair in query.split(separator: "&") {
            let kv = pair.split(separator: "=", maxSplits: 1)
            if kv.count == 2 {
                let decoded = String(kv[1]).removingPercentEncoding ?? String(kv[1])
                if kv[0] == "room" && !decoded.isEmpty { room = decoded }
                if kv[0] == "viewer" && !decoded.isEmpty { viewer = decoded.lowercased() }
            }
        }
        let safeRoom = String(room.unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) || $0 == "_" || $0 == "-" })
        let finalRoom = safeRoom.isEmpty ? "default" : safeRoom
        let dir = overrideWebURL.deletingLastPathComponent()
        let fileURL = dir.appendingPathComponent("special_events_\(finalRoom).json")

        arenaLock.lock()
        defer { arenaLock.unlock() }

        if method == "POST" {
            let incomingObj = (try? JSONSerialization.jsonObject(with: body)) as? [String: Any]
            let incomingArr = incomingObj?["events"] as? [[String: Any]] ?? []
            let replaceAll = (incomingObj?["replace"] as? Bool) ?? false
            let ownerRole = (incomingObj?["ownerRole"] as? String)?.lowercased() ?? ""

            var mergedById: [String: [String: Any]] = [:]
            if let existingData = try? Data(contentsOf: fileURL),
               let existingObj = try? JSONSerialization.jsonObject(with: existingData) as? [String: Any],
               let existingArr = existingObj["events"] as? [[String: Any]] {
                for item in existingArr {
                    guard let id = item["id"] as? String else { continue }
                    if replaceAll {
                        if ownerRole.isEmpty {
                            continue
                        }
                        // Only replace events belonging to ownerRole; keep partner's hidden surprises intact!
                        let creator = (item["createdBy"] as? String)?.lowercased() ?? ""
                        if creator == ownerRole || creator.isEmpty {
                            continue
                        }
                    }
                    mergedById[id] = item
                }
            }
            for item in incomingArr {
                if let id = item["id"] as? String { mergedById[id] = item }
            }
            var sorted = Array(mergedById.values).sorted {
                let a = ($0["triggerTs"] as? NSNumber)?.doubleValue ?? 0
                let b = ($1["triggerTs"] as? NSNumber)?.doubleValue ?? 0
                return a < b
            }
            if sorted.count > 40 { sorted = Array(sorted.suffix(40)) }
            let outObj: [String: Any] = ["events": sorted]
            if let outData = try? JSONSerialization.data(withJSONObject: outObj) {
                try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
                try? outData.write(to: fileURL, options: .atomic)
                if !viewer.isEmpty {
                    let visible = sorted.filter {
                        let c = ($0["createdBy"] as? String)?.lowercased() ?? ""
                        return c.isEmpty || c == viewer
                    }
                    let respData = (try? JSONSerialization.data(withJSONObject: ["events": visible])) ?? Data("{\"events\":[]}".utf8)
                    sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: respData)
                    return
                }
                sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: outData)
                return
            }
            sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: Data("{\"events\":[]}".utf8))
            return
        }

        if !viewer.isEmpty,
           let rawData = try? Data(contentsOf: fileURL),
           let obj = try? JSONSerialization.jsonObject(with: rawData) as? [String: Any],
           let allArr = obj["events"] as? [[String: Any]] {
            let visible = allArr.filter {
                let c = ($0["createdBy"] as? String)?.lowercased() ?? ""
                return c.isEmpty || c == viewer
            }
            let respData = (try? JSONSerialization.data(withJSONObject: ["events": visible])) ?? Data("{\"events\":[]}".utf8)
            sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: respData)
            return
        }

        let data = (try? Data(contentsOf: fileURL)) ?? Data("{\"events\":[]}".utf8)
        sendHTTPResponse(fd, status: "200 OK", mimeType: "application/json; charset=utf-8", body: data)
    }

    private func handleClient(_ fd: Int32) {
        defer { Darwin.close(fd) }
        var rawData = Data()
        var buf = [UInt8](repeating: 0, count: 8192)
        var headerEndRange: Range<Data.Index>? = nil
        var contentLength = 0
        let sep = Data("\r\n\r\n".utf8)

        while rawData.count < 262_144 {
            let n = Darwin.read(fd, &buf, buf.count)
            if n <= 0 { break }
            rawData.append(buf, count: n)
            if headerEndRange == nil, let r = rawData.range(of: sep) {
                headerEndRange = r
                if let headerStr = String(data: rawData[..<r.lowerBound], encoding: .utf8) {
                    for line in headerStr.split(separator: "\r\n") {
                        if line.lowercased().hasPrefix("content-length:") {
                            let val = line.dropFirst("content-length:".count).trimmingCharacters(in: .whitespaces)
                            contentLength = Int(val) ?? 0
                        }
                    }
                }
            }
            if let r = headerEndRange {
                let bodyLen = rawData.count - r.upperBound
                if bodyLen >= contentLength { break }
            }
        }

        guard let r = headerEndRange,
              let headerStr = String(data: rawData[..<r.lowerBound], encoding: .utf8) else { return }

        let firstLine = headerStr.split(separator: "\r\n", maxSplits: 1).first ?? ""
        let parts = firstLine.split(separator: " ")
        let method = parts.count >= 1 ? String(parts[0]).uppercased() : "GET"
        var rawPath = parts.count >= 2 ? String(parts[1]) : "/"
        var query = ""
        if let qIdx = rawPath.firstIndex(of: "?") {
            query = String(rawPath[rawPath.index(after: qIdx)...])
            rawPath = String(rawPath[..<qIdx])
        }

        if rawPath == "/api/arena" {
            let bodyData = rawData.subdata(in: r.upperBound..<rawData.count)
            handleArenaAPI(fd, method: method, query: query, body: bodyData)
            return
        }

        if rawPath == "/api/special-events" {
            let bodyData = rawData.subdata(in: r.upperBound..<rawData.count)
            handleSpecialEventsAPI(fd, method: method, query: query, body: bodyData)
            return
        }

        if rawPath.isEmpty || rawPath == "/" {
            rawPath = "/index.html"
        }

        let fileName = (rawPath as NSString).lastPathComponent
        let overrideCandidate = overrideWebURL.appendingPathComponent(fileName)
        let bundleCandidate = bundleWebURL.appendingPathComponent(fileName)
        let fileURL: URL
        if useOverride && FileManager.default.fileExists(atPath: overrideCandidate.path) {
            fileURL = overrideCandidate
        } else {
            fileURL = bundleCandidate
        }

        guard FileManager.default.fileExists(atPath: fileURL.path),
              let data = try? Data(contentsOf: fileURL) else {
            sendHTTPResponse(fd, status: "404 Not Found", mimeType: "text/plain; charset=utf-8", body: Data("Not Found".utf8))
            return
        }

        let mimeType: String
        switch fileURL.pathExtension.lowercased() {
        case "html": mimeType = "text/html; charset=utf-8"
        case "css":  mimeType = "text/css; charset=utf-8"
        case "js":   mimeType = "application/javascript; charset=utf-8"
        case "json": mimeType = "application/json; charset=utf-8"
        case "png":  mimeType = "image/png"
        case "webp": mimeType = "image/webp"
        case "svg":  mimeType = "image/svg+xml"
        default:     mimeType = "application/octet-stream"
        }

        sendHTTPResponse(fd, status: "200 OK", mimeType: mimeType, body: data)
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
    var disableButtonDrag = false

    private var dragStartScreenPoint: NSPoint?
    private var dragStartWindowOrigin: NSPoint?
    private var didDrag = false
    private var startedInsideButton = false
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
        let viewPt = convert(event.locationInWindow, from: nil)
        let dist = hypot(viewPt.x - bounds.midX, viewPt.y - bounds.midY)
        startedInsideButton = dist <= 30.0
        super.mouseDown(with: event)
    }

    override func mouseDragged(with event: NSEvent) {
        if disableButtonDrag && startedInsideButton {
            super.mouseDragged(with: event)
            return
        }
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
    private var updateCheckTimer: Timer?
    private var bundleWebDir: URL?
    private var overrideWebDir: URL!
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
    private var currentTheme = Prefs.savedTheme
    private var availableThemes: [(id: String, name: String)] = [
        ("minimal", "极简小点"),
        ("calico", "像素三花猫"),
        ("luck", "luck"),
        ("dj", "DJ 打碟"),
        ("tennis", "网球"),
        ("rally", "网球对打"),
        ("rps", "剪刀石头布"),
        ("darts", "丢飞镖"),
        ("weather", "天气水晶球"),
        ("fishing", "冰窟垂钓"),
        ("rainbow", "彩虹"),
        ("heart", "心动充能"),
        ("sunset", "400天夕阳"),
        ("kunkun", "kunkun 🏀"),
        ("christmas", "圣诞快乐 🎄"),
        ("newyear2027", "跨年 2027 🎆"),
    ]
    private var myMoodEnabled = false
    private var myMoodValue = "😊"
    private var myMoodLabel = "开心"
    private var partnerMoodEnabled = false
    private var partnerMoodValue = ""
    private var partnerMoodLabel = ""
    private var receiveThemeAnim = Prefs.receiveThemeAnim
    private var showPartnerMood = Prefs.showPartnerMood
    private var myCity = Prefs.savedCity
    private var customActions: [(title: String, js: String)] = []
    private var moodPresets: [(emoji: String, name: String)] = [
        ("😊", "开心"),
        ("😠", "生气"),
        ("😣", "烦恼"),
        ("🍚", "吃饭"),
        ("💼", "开会"),
        ("🥰", "幸福"),
    ]
    private var pendingUpdate: UpdateManifest?
    private var isUpdating = false
    private var specialStudioWindow: NSWindow?
    private var specialOverlayPanel: NSPanel?
    private var specialOverlayClosePanel: NSPanel?
    private var specialOverlayWebView: WKWebView?
    private var specialEventTimer: Timer?
    private let firedSpecialEventsKey = "dot_fired_special_event_ids"

    func applicationDidFinishLaunching(_ notification: Notification) {
        let appSupport = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        overrideWebDir = appSupport.appendingPathComponent("Dot/web", isDirectory: true)

        if let webDir = Bundle.main.resourceURL?.appendingPathComponent("web"),
           FileManager.default.fileExists(atPath: webDir.path) {
            bundleWebDir = webDir
            let server = EmbeddedHTTPServer(bundleWebURL: webDir, overrideWebURL: overrideWebDir)
            if server.start() {
                localServer = server
            }
        }
        setupEditMainMenu()
        setupStatusItem()
        setupFloatingPanel()
        registerGlobalHotKey()
        observeReopenNotification()
        startSpecialEventScheduler()
        scheduleUpdateChecks()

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
        let hasUpdate = pendingUpdate != nil

        let image = NSImage(size: NSSize(width: 18, height: 18), flipped: false) { _ in
            // Warm sunlit glow halo when unread (replaces anxious red dot)
            if unread {
                let haloRect = NSRect(x: 1.4, y: 1.4, width: 15.2, height: 15.2)
                NSColor(calibratedRed: 0.96, green: 0.72, blue: 0.42, alpha: 0.34).setFill()
                NSBezierPath(ovalIn: haloRect).fill()
            }

            // Outer minimalist ring (turns warm sunlit gold when unread; adapts to Light/Dark menu bar otherwise)
            let ringRect = NSRect(x: 3.0, y: 3.0, width: 12.0, height: 12.0)
            let ringPath = NSBezierPath(ovalIn: ringRect)
            ringPath.lineWidth = unread ? 1.65 : 1.35
            if unread {
                NSColor(calibratedRed: 0.94, green: 0.67, blue: 0.34, alpha: 1.0).setStroke()
            } else {
                let ringAlpha: CGFloat = visible ? 0.88 : 0.42
                NSColor.labelColor.withAlphaComponent(ringAlpha).setStroke()
            }
            ringPath.stroke()

            // Center online/offline dot
            let centerDot = NSRect(x: 7.2, y: 7.2, width: 3.6, height: 3.6)
            let centerColor: NSColor = online
                ? NSColor(calibratedRed: 0.41, green: 0.71, blue: 0.49, alpha: 1.0)
                : NSColor.labelColor.withAlphaComponent(0.32)
            centerColor.setFill()
            NSBezierPath(ovalIn: centerDot).fill()

            // Warm yellow update dot on top-left
            if hasUpdate {
                let yellowDot = NSRect(x: 1.6, y: 11.8, width: 4.4, height: 4.4)
                NSColor(calibratedRed: 0.92, green: 0.70, blue: 0.22, alpha: 1.0).setFill()
                NSBezierPath(ovalIn: yellowDot).fill()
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
            let unreadNote = NSMenuItem(title: "✦ 收到一份暖光想念", action: #selector(showWidget), keyEquivalent: "")
            unreadNote.target = self
            menu.addItem(unreadNote)
        }

        if showPartnerMood && partnerMoodEnabled && !partnerMoodValue.isEmpty {
            let suffix = (!partnerMoodLabel.isEmpty && partnerMoodLabel != partnerMoodValue)
                ? " \(partnerMoodLabel)"
                : ""
            let partnerMoodItem = NSMenuItem(title: "TA 的心情：\(partnerMoodValue)\(suffix)", action: nil, keyEquivalent: "")
            partnerMoodItem.isEnabled = false
            menu.addItem(partnerMoodItem)
        }

        if let update = pendingUpdate {
            let upTitle = isUpdating ? "正在升级到 v\(update.version)…" : "⬆ 发现新版本 v\(update.version)（点击升级）"
            let upItem = NSMenuItem(title: upTitle, action: #selector(performHotUpdate), keyEquivalent: "")
            upItem.target = self
            upItem.isEnabled = !isUpdating
            menu.addItem(upItem)
        }

        menu.addItem(.separator())

        let calItem = NSMenuItem(title: "打开想念日历 ↗", action: #selector(openMemoryCalendar), keyEquivalent: "")
        calItem.target = self
        menu.addItem(calItem)

        let arenaItem = NSMenuItem(title: "打开竞技排行 ↗", action: #selector(openArenaLeaderboard), keyEquivalent: "")
        arenaItem.target = self
        menu.addItem(arenaItem)

        let specialItem = NSMenuItem(title: "特殊事件…", action: #selector(openSpecialEventStudio), keyEquivalent: "")
        specialItem.target = self
        menu.addItem(specialItem)

        if latestOwnSpecialEvent() != nil {
            let fireNowItem = NSMenuItem(title: "🎆 立即双端播放特殊事件", action: #selector(fireLatestSpecialEventNow), keyEquivalent: "")
            fireNowItem.target = self
            menu.addItem(fireNowItem)
        }

        if specialOverlayPanel != nil {
            let stopOverlayItem = NSMenuItem(title: "结束当前全屏特效", action: #selector(closeSpecialEventOverlay), keyEquivalent: "")
            stopOverlayItem.target = self
            menu.addItem(stopOverlayItem)
        }

        if currentTheme == "rally" {
            let resetRallyItem = NSMenuItem(title: "重开网球对打", action: #selector(resetRallyMenuItem), keyEquivalent: "")
            resetRallyItem.target = self
            menu.addItem(resetRallyItem)
        } else if currentTheme == "rps" {
            let resetRpsItem = NSMenuItem(title: "重开剪刀石头布", action: #selector(resetRpsMenuItem), keyEquivalent: "")
            resetRpsItem.target = self
            menu.addItem(resetRpsItem)
        } else if currentTheme == "darts" {
            let resetDartsItem = NSMenuItem(title: "重开丢飞镖", action: #selector(resetDartsMenuItem), keyEquivalent: "")
            resetDartsItem.target = self
            menu.addItem(resetDartsItem)
        } else if currentTheme == "weather" {
            let cityTitle = myCity.isEmpty ? "设置我的城市…" : "设置我的城市（\(myCity)）…"
            let cityItem = NSMenuItem(title: cityTitle, action: #selector(openCityPrompt), keyEquivalent: "")
            cityItem.target = self
            menu.addItem(cityItem)
        } else if currentTheme == "fishing" {
            let resetFishItem = NSMenuItem(title: "重开冰窟垂钓", action: #selector(resetFishingMenuItem), keyEquivalent: "")
            resetFishItem.target = self
            menu.addItem(resetFishItem)
        }

        for act in customActions {
            let item = NSMenuItem(title: act.title, action: #selector(runCustomActionMenuItem(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = act.js
            menu.addItem(item)
        }

        // My Mood submenu
        let moodTitle = (myMoodEnabled && !myMoodValue.isEmpty) ? "我的心情（\(myMoodValue)）" : "我的心情（已关闭）"
        let moodMenuItem = NSMenuItem(title: moodTitle, action: nil, keyEquivalent: "")
        let moodSubmenu = NSMenu(title: "我的心情")
        let isPresetActive = myMoodEnabled && moodPresets.contains(where: { $0.emoji == myMoodValue })
        for preset in moodPresets {
            let item = NSMenuItem(title: "\(preset.emoji) \(preset.name)", action: #selector(selectMoodPresetMenuItem(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = [preset.emoji, preset.name]
            item.state = (myMoodEnabled && myMoodValue == preset.emoji) ? .on : .off
            moodSubmenu.addItem(item)
        }
        moodSubmenu.addItem(.separator())
        let customTitle = (myMoodEnabled && !isPresetActive && !myMoodValue.isEmpty)
            ? "自定义（\(myMoodValue)）…"
            : "自定义（1个Emoji或5英文字符）…"
        let customMoodItem = NSMenuItem(title: customTitle, action: #selector(openCustomMoodPrompt), keyEquivalent: "")
        customMoodItem.target = self
        customMoodItem.state = (myMoodEnabled && !isPresetActive && !myMoodValue.isEmpty) ? .on : .off
        moodSubmenu.addItem(customMoodItem)

        let clearMoodItem = NSMenuItem(title: "关闭心情状态", action: #selector(clearMoodMenuItem), keyEquivalent: "")
        clearMoodItem.target = self
        clearMoodItem.state = myMoodEnabled ? .off : .on
        moodSubmenu.addItem(clearMoodItem)
        moodSubmenu.addItem(.separator())
        let showPartnerItem = NSMenuItem(title: "显示 TA 的心情", action: #selector(toggleShowPartnerMood), keyEquivalent: "")
        showPartnerItem.target = self
        showPartnerItem.state = showPartnerMood ? .on : .off
        moodSubmenu.addItem(showPartnerItem)
        moodMenuItem.submenu = moodSubmenu
        menu.addItem(moodMenuItem)

        // Theme submenu
        let themeMenuItem = NSMenuItem(title: "主题", action: nil, keyEquivalent: "")
        let themeSubmenu = NSMenu(title: "主题")
        for t in availableThemes {
            let item = NSMenuItem(title: t.name, action: #selector(selectThemeMenuItem(_:)), keyEquivalent: "")
            item.target = self
            item.representedObject = t.id
            item.state = (t.id == currentTheme) ? .on : .off
            themeSubmenu.addItem(item)
        }
        themeMenuItem.submenu = themeSubmenu
        menu.addItem(themeMenuItem)

        let recvAnimItem = NSMenuItem(title: "同步播放 TA 的主题动画", action: #selector(toggleReceiveThemeAnim), keyEquivalent: "")
        recvAnimItem.target = self
        recvAnimItem.state = receiveThemeAnim ? .on : .off
        menu.addItem(recvAnimItem)

        let toggleTitle = isWidgetVisible ? "隐藏浮窗（⌃⌥D 呼出/隐藏）" : "显示浮窗（⌃⌥D 呼出/隐藏）"
        let toggleItem = NSMenuItem(title: toggleTitle, action: #selector(toggleWidgetVisibility), keyEquivalent: "")
        toggleItem.target = self
        menu.addItem(toggleItem)

        let urlItem = NSMenuItem(title: "设置专属链接…", action: #selector(openURLSettings), keyEquivalent: "")
        urlItem.target = self
        menu.addItem(urlItem)

        let localVer = localServer?.activeVersion ?? "1.1.0"
        let checkTitle = isUpdating ? "正在升级…" : "检查更新（v\(localVer)）"
        let checkItem = NSMenuItem(title: checkTitle, action: #selector(manualCheckForUpdates), keyEquivalent: "")
        checkItem.target = self
        checkItem.isEnabled = !isUpdating
        menu.addItem(checkItem)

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
        let escapedTheme = currentTheme.replacingOccurrences(of: "\"", with: "")
        var initMoodScript = ""
        if let savedMood = Prefs.savedMoodJSON,
           let data = savedMood.data(using: .utf8),
           (try? JSONSerialization.jsonObject(with: data)) != nil {
            initMoodScript = "window.__DOT_INITIAL_MOOD__ = \(savedMood);"
        }
        initMoodScript += " window.__DOT_RECV_THEME_ANIM__ = \(receiveThemeAnim ? "true" : "false");"
        initMoodScript += " window.__DOT_SHOW_PARTNER_MOOD__ = \(showPartnerMood ? "true" : "false");"
        if !myCity.isEmpty {
            initMoodScript += " window.__DOT_INITIAL_CITY__ = \(jsStringLiteral(myCity));"
        }
        let injectFlag = WKUserScript(
            source: """
            window.__DOT_NATIVE_WIDGET__ = true;
            window.__DOT_INITIAL_THEME__ = "\(escapedTheme)";
            \(initMoodScript)
            """,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        userContent.addUserScript(injectFlag)
        userContent.add(self, name: "dotState")
        userContent.add(self, name: "dotNative")
        config.userContentController = userContent

        webView = DraggableWebView(frame: container.bounds, configuration: config)
        webView.disableButtonDrag = (currentTheme == "darts")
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
        if message.name == "dotNative", let body = message.body as? [String: Any], let action = body["action"] as? String {
            handleNativeBridgeMessage(action: action, body: body)
            return
        }
        guard message.name == "dotState",
              let body = message.body as? [String: Any] else {
            return
        }
        hasUnread = (body["unread"] as? Bool) ?? false
        partnerOnline = (body["online"] as? Bool) ?? false
        isConnected = (body["connected"] as? Bool) ?? false
        transportLabel = (body["transport"] as? String) ?? "连接中"
        footerStats = (body["stats"] as? String) ?? ""

        if let t = body["theme"] as? String, !t.isEmpty {
            currentTheme = t
            Prefs.savedTheme = t
            webView.disableButtonDrag = (t == "darts")
        }
        if let rawThemes = body["themes"] as? [[String: Any]] {
            let parsed = rawThemes.compactMap { dict -> (String, String)? in
                guard let id = dict["id"] as? String, let name = dict["name"] as? String else { return nil }
                return (id, name)
            }
            if !parsed.isEmpty {
                availableThemes = parsed
            }
        }
        if let showMood = body["showPartnerMood"] as? Bool {
            showPartnerMood = showMood
            Prefs.showPartnerMood = showMood
        }
        if let city = body["myCity"] as? String, !city.isEmpty {
            myCity = city
            Prefs.savedCity = city
        }
        if let recv = body["receiveThemeAnim"] as? Bool {
            receiveThemeAnim = recv
            Prefs.receiveThemeAnim = recv
        }
        if let rawMyMood = body["myMood"] as? [String: Any] {
            myMoodEnabled = (rawMyMood["enabled"] as? Bool) ?? false
            if let v = rawMyMood["value"] as? String, !v.isEmpty {
                myMoodValue = v
            }
            myMoodLabel = (rawMyMood["label"] as? String) ?? ""
            if let data = try? JSONSerialization.data(withJSONObject: rawMyMood),
               let jsonStr = String(data: data, encoding: .utf8) {
                Prefs.savedMoodJSON = jsonStr
            }
        }
        if let rawPartnerMood = body["partnerMood"] as? [String: Any] {
            partnerMoodEnabled = (rawPartnerMood["enabled"] as? Bool) ?? false
            partnerMoodValue = (rawPartnerMood["value"] as? String) ?? ""
            partnerMoodLabel = (rawPartnerMood["label"] as? String) ?? ""
        }
        if let rawPresets = body["moodPresets"] as? [[String: Any]] {
            let parsed = rawPresets.compactMap { dict -> (String, String)? in
                guard let emoji = dict["emoji"] as? String, let name = dict["name"] as? String else { return nil }
                return (emoji, name)
            }
            if !parsed.isEmpty {
                moodPresets = parsed
            }
        }
        if let rawActions = body["customActions"] as? [[String: Any]] {
            customActions = rawActions.compactMap { dict -> (String, String)? in
                guard let title = dict["title"] as? String, let js = dict["js"] as? String,
                      !title.isEmpty, !js.isEmpty else { return nil }
                return (title, js)
            }
        }
        updateStatusBarIcon()
        webView.syncHoverWithLiveCursor()
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        syncUpdateIndicatorToWeb()
    }

    // MARK: - Hot Update Engine (GitHub Pages version.json)

    private func scheduleUpdateChecks() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 4.0) { [weak self] in
            self?.checkForUpdates(manual: false)
        }
        updateCheckTimer = Timer.scheduledTimer(withTimeInterval: 7200, repeats: true) { [weak self] _ in
            self?.checkForUpdates(manual: false)
        }
    }

    private func syncUpdateIndicatorToWeb() {
        updateStatusBarIcon()
        if let up = pendingUpdate {
            let ver = up.version.replacingOccurrences(of: "\"", with: "")
            webView?.evaluateJavaScript("window.dotSetUpdateAvailable?.(true, \"\(ver)\");", completionHandler: nil)
        } else {
            webView?.evaluateJavaScript("window.dotSetUpdateAvailable?.(false, \"\");", completionHandler: nil)
        }
    }

    @objc private func manualCheckForUpdates() {
        checkForUpdates(manual: true)
    }

    private func checkForUpdates(manual: Bool) {
        let ts = Int(Date().timeIntervalSince1970)
        guard let url = URL(string: "\(Prefs.updateBaseURL)/version.json?t=\(ts)") else { return }

        var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        req.setValue("no-cache", forHTTPHeaderField: "Cache-Control")

        URLSession.shared.dataTask(with: req) { [weak self] data, response, error in
            guard let self else { return }
            let httpStatus = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard error == nil, httpStatus == 200, let data,
                  let remote = try? JSONDecoder().decode(UpdateManifest.self, from: data) else {
                if manual {
                    DispatchQueue.main.async {
                        self.showInfoAlert(
                            title: "暂时无法获取更新",
                            message: "请确认网络畅通且 GitHub Pages 已开启（当前版本 v\(self.localServer?.activeVersion ?? "1.1.0")）。"
                        )
                    }
                }
                return
            }

            let bundleVer = (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "1.0.0"
            let localVer = self.localServer?.activeVersion ?? bundleVer
            let needsApp = self.needsNativeAppUpdate(remote)
            let hasNewer = needsApp || compareSemVer(remote.version, localVer) > 0

            DispatchQueue.main.async {
                if hasNewer {
                    self.pendingUpdate = remote
                    self.syncUpdateIndicatorToWeb()
                    if manual {
                        self.promptAndApplyUpdate(remote)
                    }
                } else {
                    self.pendingUpdate = nil
                    self.syncUpdateIndicatorToWeb()
                    if manual {
                        self.showInfoAlert(
                            title: "已是最新版本",
                            message: "当前版本 v\(localVer) 已是最新。"
                        )
                    }
                }
            }
        }.resume()
    }

    private func needsNativeAppUpdate(_ manifest: UpdateManifest) -> Bool {
        guard let remoteAppVer = manifest.appVersion, !remoteAppVer.isEmpty else { return false }
        let bundleVer = (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "1.0.0"
        return compareSemVer(remoteAppVer, bundleVer) > 0
    }

    private func promptAndApplyUpdate(_ manifest: UpdateManifest) {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "发现新版本 v\(manifest.version)"
        let suffix = needsNativeAppUpdate(manifest)
            ? "\n\n（本次包含客户端更新，将自动下载覆盖并重启 Dot，原有配置与记录全部保留）"
            : ""
        alert.informativeText = (manifest.notes ?? "包含新皮肤或体验优化，点击立即升级。") + suffix
        alert.alertStyle = .informational
        alert.addButton(withTitle: "立即升级")
        alert.addButton(withTitle: "稍后再说")
        if alert.runModal() == .alertFirstButtonReturn {
            performHotUpdate()
        }
    }

    @objc private func performHotUpdate() {
        guard let manifest = pendingUpdate, !isUpdating else { return }
        if needsNativeAppUpdate(manifest) {
            performNativeAppUpdate(manifest)
            return
        }
        isUpdating = true

        let filesToFetch = manifest.files.isEmpty
            ? ["index.html", "styles.css", "app.js", "themes.js"]
            : manifest.files
        let ts = Int(Date().timeIntervalSince1970)

        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let self else { return }
            let fm = FileManager.default
            let stagingDir = self.overrideWebDir.deletingLastPathComponent().appendingPathComponent("web_staging_\(ts)", isDirectory: true)

            do {
                try fm.createDirectory(at: stagingDir, withIntermediateDirectories: true)

                // Copy baseline bundled assets (e.g., mqtt.min.js) first
                if let bundleDir = self.bundleWebDir,
                   let baseItems = try? fm.contentsOfDirectory(atPath: bundleDir.path) {
                    for name in baseItems {
                        let src = bundleDir.appendingPathComponent(name)
                        let dst = stagingDir.appendingPathComponent(name)
                        try? fm.copyItem(at: src, to: dst)
                    }
                }

                // Download updated files synchronously on background queue
                let group = DispatchGroup()
                var downloadError: String?
                let lock = NSLock()

                for file in filesToFetch {
                    let safeName = (file as NSString).lastPathComponent
                    guard let fileURL = URL(string: "\(Prefs.updateBaseURL)/\(safeName)?t=\(ts)") else { continue }
                    group.enter()
                    var req = URLRequest(url: fileURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
                    req.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
                    URLSession.shared.dataTask(with: req) { data, resp, err in
                        defer { group.leave() }
                        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
                        guard err == nil, code == 200, let data, !data.isEmpty else {
                            lock.lock()
                            downloadError = "下载 \(safeName) 失败 (HTTP \(code))"
                            lock.unlock()
                            return
                        }
                        do {
                            try data.write(to: stagingDir.appendingPathComponent(safeName))
                        } catch {
                            lock.lock()
                            downloadError = "写入 \(safeName) 失败"
                            lock.unlock()
                        }
                    }.resume()
                }

                group.wait()

                if let errMsg = downloadError {
                    try? fm.removeItem(at: stagingDir)
                    DispatchQueue.main.async {
                        self.isUpdating = false
                        self.showInfoAlert(title: "升级失败", message: "\(errMsg)，请稍后重试。")
                    }
                    return
                }

                // Write new version.json into staging
                let manifestData = try JSONEncoder().encode(manifest)
                try manifestData.write(to: stagingDir.appendingPathComponent("version.json"))

                // Atomically replace overrideWebDir
                if fm.fileExists(atPath: self.overrideWebDir.path) {
                    try fm.removeItem(at: self.overrideWebDir)
                }
                try fm.moveItem(at: stagingDir, to: self.overrideWebDir)

                DispatchQueue.main.async {
                    self.isUpdating = false
                    self.pendingUpdate = nil
                    self.localServer?.refreshActiveSource()
                    self.syncUpdateIndicatorToWeb()
                    self.reloadWidget()
                    self.showInfoAlert(
                        title: "已升级到 v\(manifest.version)",
                        message: manifest.notes ?? "新版本已生效！"
                    )
                }
            } catch {
                try? fm.removeItem(at: stagingDir)
                DispatchQueue.main.async {
                    self.isUpdating = false
                    self.showInfoAlert(title: "升级失败", message: error.localizedDescription)
                }
            }
        }
    }

    private func performNativeAppUpdate(_ manifest: UpdateManifest) {
        let targetAppURL = Bundle.main.bundleURL
        let parentDir = targetAppURL.deletingLastPathComponent()
        guard FileManager.default.isWritableFile(atPath: parentDir.path) else {
            showInfoAlert(
                title: "无法自动覆盖当前位置",
                message: "请先将 Dot.app 拖到「应用程序」文件夹后再点击升级。"
            )
            return
        }

        isUpdating = true
        let ts = Int(Date().timeIntervalSince1970)
        let zipName = (manifest.appZip?.isEmpty == false ? manifest.appZip! : "Dot.zip")
        guard let zipURL = URL(string: "\(Prefs.updateBaseURL)/\(zipName)?t=\(ts)") else {
            isUpdating = false
            return
        }

        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            guard let self else { return }
            let fm = FileManager.default
            let workDir = URL(fileURLWithPath: NSTemporaryDirectory(), isDirectory: true)
                .appendingPathComponent("dot_app_update_\(ts)", isDirectory: true)
            let localZip = workDir.appendingPathComponent("Dot.zip")
            let extractDir = workDir.appendingPathComponent("extracted", isDirectory: true)

            let fail: (String) -> Void = { msg in
                try? fm.removeItem(at: workDir)
                DispatchQueue.main.async {
                    self.isUpdating = false
                    self.showInfoAlert(title: "自动升级失败", message: msg)
                }
            }

            do {
                try fm.createDirectory(at: extractDir, withIntermediateDirectories: true)

                var req = URLRequest(url: zipURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 45)
                req.setValue("no-cache", forHTTPHeaderField: "Cache-Control")

                let sem = DispatchSemaphore(value: 0)
                var fetchedData: Data?
                var statusCode = 0
                var netErr: Error?

                URLSession.shared.dataTask(with: req) { data, resp, err in
                    fetchedData = data
                    statusCode = (resp as? HTTPURLResponse)?.statusCode ?? 0
                    netErr = err
                    sem.signal()
                }.resume()
                sem.wait()

                guard netErr == nil, statusCode == 200, let zipData = fetchedData, zipData.count > 50_000 else {
                    fail("下载新客户端失败（HTTP \(statusCode)），请稍后重试。")
                    return
                }
                try zipData.write(to: localZip)

                let unzip = Process()
                unzip.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
                unzip.arguments = ["-xk", localZip.path, extractDir.path]
                try unzip.run()
                unzip.waitUntilExit()
                guard unzip.terminationStatus == 0 else {
                    fail("解压新客户端失败，请稍后重试。")
                    return
                }

                let newAppURL = extractDir.appendingPathComponent("Dot.app", isDirectory: true)
                let newBinURL = newAppURL.appendingPathComponent("Contents/MacOS/Dot")
                guard fm.isExecutableFile(atPath: newBinURL.path) else {
                    fail("下载的安装包结构异常，已取消替换。")
                    return
                }

                let xattr = Process()
                xattr.executableURL = URL(fileURLWithPath: "/usr/bin/xattr")
                xattr.arguments = ["-dr", "com.apple.quarantine", newAppURL.path]
                try? xattr.run()
                xattr.waitUntilExit()

                let scriptURL = workDir.appendingPathComponent("apply_update.sh")
                let scriptBody = """
                #!/bin/bash
                OLD_PID="$1"
                TARGET_APP="$2"
                NEW_APP="$3"
                WORK_DIR="$4"
                for i in $(seq 1 40); do
                  if ! kill -0 "$OLD_PID" 2>/dev/null; then break; fi
                  sleep 0.15
                done
                BACKUP_APP="${TARGET_APP}.old_backup"
                rm -rf "$BACKUP_APP"
                if mv "$TARGET_APP" "$BACKUP_APP" && mv "$NEW_APP" "$TARGET_APP"; then
                  rm -rf "$BACKUP_APP"
                else
                  if [ -d "$BACKUP_APP" ] && [ ! -d "$TARGET_APP" ]; then
                    mv "$BACKUP_APP" "$TARGET_APP"
                  fi
                fi
                /usr/bin/xattr -dr com.apple.quarantine "$TARGET_APP" 2>/dev/null || true
                /usr/bin/open -n "$TARGET_APP"
                rm -rf "$WORK_DIR"
                """
                try scriptBody.write(to: scriptURL, atomically: true, encoding: .utf8)
                try fm.setAttributes([.posixPermissions: 0o755], ofItemAtPath: scriptURL.path)

                let runner = Process()
                runner.executableURL = URL(fileURLWithPath: "/bin/bash")
                runner.arguments = [
                    scriptURL.path,
                    String(ProcessInfo.processInfo.processIdentifier),
                    targetAppURL.path,
                    newAppURL.path,
                    workDir.path,
                ]
                try runner.run()

                DispatchQueue.main.async {
                    self.quitApp()
                }
            } catch {
                fail(error.localizedDescription)
            }
        }
    }

    @objc private func runCustomActionMenuItem(_ sender: NSMenuItem) {
        guard let js = sender.representedObject as? String, !js.isEmpty else { return }
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    private func showInfoAlert(title: String, message: String) {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = message
        alert.alertStyle = .informational
        alert.addButton(withTitle: "好的")
        alert.runModal()
    }

    @objc private func openMemoryCalendar() {
        openLocalOrRemotePage("calendar.html")
    }

    @objc private func openArenaLeaderboard() {
        openLocalOrRemotePage("leaderboard.html")
    }

    private func currentRoomName() -> String {
        let raw = currentURLString
        if let range = raw.range(of: "room=") {
            let tail = raw[range.upperBound...]
            let token = tail.split(whereSeparator: { $0 == "&" || $0 == "#" }).first.map(String.init) ?? ""
            let safe = String(token.unicodeScalars.filter { CharacterSet.alphanumerics.contains($0) || $0 == "_" || $0 == "-" })
            if !safe.isEmpty { return safe }
        }
        return "default"
    }

    @objc private func openSpecialEventStudio() {
        NSApp.activate(ignoringOtherApps: true)
        if let existing = specialStudioWindow {
            existing.makeKeyAndOrderFront(nil)
            return
        }

        var fragment = ""
        if let hashIdx = currentURLString.firstIndex(of: "#") {
            fragment = String(currentURLString[currentURLString.index(after: hashIdx)...])
        } else if currentURLString.contains("room=") {
            fragment = currentURLString
        }
        let port = localServer?.port ?? 18910
        let baseURL = "http://127.0.0.1:\(port)/special-event.html"
        let targetStr = fragment.isEmpty ? baseURL : "\(baseURL)#\(fragment)"
        guard let url = URL(string: targetStr) else { return }

        let win = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1020, height: 680),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        win.title = "Dot · 特殊事件工坊"
        win.center()
        win.isReleasedWhenClosed = false

        let cfg = WKWebViewConfiguration()
        let uc = WKUserContentController()
        uc.add(self, name: "dotNative")
        cfg.userContentController = uc
        let wv = WKWebView(frame: win.contentView?.bounds ?? .zero, configuration: cfg)
        wv.autoresizingMask = [.width, .height]
        wv.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15))
        win.contentView?.addSubview(wv)

        NotificationCenter.default.addObserver(forName: NSWindow.willCloseNotification, object: win, queue: .main) { [weak self] _ in
            self?.specialStudioWindow = nil
        }

        specialStudioWindow = win
        win.makeKeyAndOrderFront(nil)
    }

    private func handleNativeBridgeMessage(action: String, body: [String: Any]) {
        switch action {
        case "previewSpecialEvent":
            if let ev = body["event"] as? [String: Any] {
                showSpecialEventOverlay(eventDict: ev)
            }
        case "triggerSpecialEventNow":
            if let ev = body["event"] as? [String: Any] {
                fireSpecialEventBothSides(eventDict: ev)
            }
        case "updateSpecialPreview":
            if let wv = specialOverlayWebView,
               let ev = body["event"] as? [String: Any],
               let data = try? JSONSerialization.data(withJSONObject: ev),
               let jsonStr = String(data: data, encoding: .utf8) {
                wv.evaluateJavaScript("window.dotConfigureOverlay?.(\(jsonStr));", completionHandler: nil)
            }
        case "specialEventsUpdated":
            if let events = body["events"] as? [[String: Any]],
               let data = try? JSONSerialization.data(withJSONObject: events),
               let jsonStr = String(data: data, encoding: .utf8) {
                webView.evaluateJavaScript("window.dotPublishSpecialEvents?.(\(jsonStr));", completionHandler: nil)
            }
            checkScheduledSpecialEvents()
        case "reloadSpecialEvents":
            checkScheduledSpecialEvents()
        case "closeSpecialOverlay":
            closeSpecialEventOverlay()
        default:
            break
        }
    }

    private func currentRoleName() -> String {
        let raw = currentURLString.lowercased()
        if raw.contains("role=b") { return "b" }
        return "a"
    }

    private func latestOwnSpecialEvent() -> [String: Any]? {
        let room = currentRoomName()
        let myRole = currentRoleName()
        let dir = overrideWebDir.deletingLastPathComponent()
        let fileURL = dir.appendingPathComponent("special_events_\(room).json")
        guard let data = try? Data(contentsOf: fileURL),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let events = obj["events"] as? [[String: Any]] else {
            return nil
        }
        let own = events.filter {
            let c = ($0["createdBy"] as? String)?.lowercased() ?? ""
            return c.isEmpty || c == myRole
        }
        return own.last
    }

    @objc private func fireLatestSpecialEventNow() {
        guard let ev = latestOwnSpecialEvent() else { return }
        fireSpecialEventBothSides(eventDict: ev)
    }

    private func fireSpecialEventBothSides(eventDict: [String: Any]) {
        showSpecialEventOverlay(eventDict: eventDict)
        if let data = try? JSONSerialization.data(withJSONObject: eventDict),
           let jsonStr = String(data: data, encoding: .utf8) {
            webView.evaluateJavaScript("window.dotTriggerSpecialEventNow?.(\(jsonStr));", completionHandler: nil)
        }
    }

    private func startSpecialEventScheduler() {
        specialEventTimer?.invalidate()
        let timer = Timer(timeInterval: 1.0, repeats: true) { [weak self] _ in
            self?.checkScheduledSpecialEvents()
        }
        RunLoop.main.add(timer, forMode: .common)
        specialEventTimer = timer
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.9) { [weak self] in
            self?.checkScheduledSpecialEvents()
        }
    }

    private func checkScheduledSpecialEvents() {
        let room = currentRoomName()
        let dir = overrideWebDir.deletingLastPathComponent()
        let fileURL = dir.appendingPathComponent("special_events_\(room).json")
        guard let data = try? Data(contentsOf: fileURL),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let events = obj["events"] as? [[String: Any]] else {
            return
        }

        var fired = Set(UserDefaults.standard.stringArray(forKey: firedSpecialEventsKey) ?? [])
        let nowMs = Date().timeIntervalSince1970 * 1000.0
        for ev in events {
            guard let id = ev["id"] as? String,
                  let triggerTs = (ev["triggerTs"] as? NSNumber)?.doubleValue else {
                continue
            }
            if fired.contains(id) { continue }
            // Trigger on time (UTC+8 epoch ms matches exact UTC epoch ms), or catch up within 24h if Mac was asleep
            if nowMs >= triggerTs && (nowMs - triggerTs) <= 24.0 * 3600.0 * 1000.0 {
                fired.insert(id)
                let firedList: [String] = Array(Array(fired).suffix(100))
                UserDefaults.standard.set(firedList, forKey: firedSpecialEventsKey)
                showSpecialEventOverlay(eventDict: ev)
                break
            }
        }
    }

    private func showSpecialEventOverlay(eventDict: [String: Any]) {
        closeSpecialEventOverlay()
        guard let screenFrame = (NSScreen.main ?? NSScreen.screens.first)?.frame else { return }
        let port = localServer?.port ?? 18910
        guard let jsonData = try? JSONSerialization.data(withJSONObject: eventDict),
              let jsonStr = String(data: jsonData, encoding: .utf8) else { return }
        let urlSafeB64 = jsonData.base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
        guard let url = URL(string: "http://127.0.0.1:\(port)/special-overlay.html#data=\(urlSafeB64)") else { return }

        // 1. Borderless transparent fullscreen mouse-through overlay panel
        let overlay = NSPanel(
            contentRect: screenFrame,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        overlay.isOpaque = false
        overlay.backgroundColor = .clear
        overlay.hasShadow = false
        overlay.ignoresMouseEvents = true
        overlay.level = .statusBar
        overlay.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary]
        overlay.isReleasedWhenClosed = false

        let cfg = WKWebViewConfiguration()
        let uc = WKUserContentController()
        uc.addUserScript(WKUserScript(
            source: "window.__DOT_INITIAL_OVERLAY_CONFIG__ = \(jsonStr);",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        ))
        uc.add(self, name: "dotNative")
        cfg.userContentController = uc
        let wv = WKWebView(frame: NSRect(origin: .zero, size: screenFrame.size), configuration: cfg)
        wv.autoresizingMask = [.width, .height]
        wv.setValue(false, forKey: "drawsBackground")
        wv.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15))
        overlay.contentView = wv
        overlay.orderFrontRegardless()

        specialOverlayPanel = overlay
        specialOverlayWebView = wv

        // 2. Tiny clickable top-right pill to dismiss anytime while keeping the rest of screen mouse-through!
        let closeRect = NSRect(x: screenFrame.maxX - 114, y: screenFrame.maxY - 62, width: 92, height: 32)
        let closePanel = NSPanel(
            contentRect: closeRect,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        closePanel.isOpaque = false
        closePanel.backgroundColor = .clear
        closePanel.hasShadow = true
        closePanel.ignoresMouseEvents = false
        closePanel.level = NSWindow.Level(rawValue: NSWindow.Level.statusBar.rawValue + 1)
        closePanel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        closePanel.isReleasedWhenClosed = false

        let pillView = NSView(frame: NSRect(origin: .zero, size: closeRect.size))
        pillView.wantsLayer = true
        pillView.layer?.backgroundColor = NSColor(calibratedRed: 0.12, green: 0.10, blue: 0.16, alpha: 0.62).cgColor
        pillView.layer?.cornerRadius = 16
        pillView.layer?.borderWidth = 1
        pillView.layer?.borderColor = NSColor(white: 1.0, alpha: 0.32).cgColor

        let btn = NSButton(frame: pillView.bounds)
        btn.title = "✕ 结束"
        btn.isBordered = false
        btn.font = NSFont.systemFont(ofSize: 12, weight: .semibold)
        btn.contentTintColor = NSColor(calibratedWhite: 0.98, alpha: 0.96)
        btn.target = self
        btn.action = #selector(closeSpecialEventOverlay)
        pillView.addSubview(btn)

        closePanel.contentView = pillView
        closePanel.orderFrontRegardless()
        specialOverlayClosePanel = closePanel
    }

    @objc private func closeSpecialEventOverlay() {
        specialOverlayClosePanel?.orderOut(nil)
        specialOverlayClosePanel = nil
        specialOverlayPanel?.orderOut(nil)
        specialOverlayPanel = nil
        specialOverlayWebView = nil
    }

    private func openLocalOrRemotePage(_ pageName: String) {
        var fragment = ""
        if let hashIdx = currentURLString.firstIndex(of: "#") {
            fragment = String(currentURLString[currentURLString.index(after: hashIdx)...])
        } else if currentURLString.contains("room=") {
            fragment = currentURLString
        }
        let baseURL: String
        if let port = localServer?.port, port > 0 {
            baseURL = "http://127.0.0.1:\(port)/\(pageName)"
        } else {
            baseURL = "\(Prefs.updateBaseURL)/\(pageName)"
        }
        let targetStr = fragment.isEmpty ? baseURL : "\(baseURL)#\(fragment)"
        if let url = URL(string: targetStr) {
            NSWorkspace.shared.open(url)
        }
    }

    @objc private func resetFishingMenuItem() {
        webView.evaluateJavaScript("window.dotResetFishing?.();", completionHandler: nil)
    }

    private func jsStringLiteral(_ str: String) -> String {
        guard let data = try? JSONEncoder().encode(str),
              let encoded = String(data: data, encoding: .utf8) else {
            return "\"\""
        }
        return encoded
    }

    @objc private func selectMoodPresetMenuItem(_ sender: NSMenuItem) {
        guard let pair = sender.representedObject as? [String], pair.count == 2 else { return }
        let valLit = jsStringLiteral(pair[0])
        let labelLit = jsStringLiteral(pair[1])
        webView.evaluateJavaScript("window.dotSetMood?.(\(valLit), \(labelLit));", completionHandler: nil)
    }

    @objc private func clearMoodMenuItem() {
        webView.evaluateJavaScript("window.dotClearMood?.();", completionHandler: nil)
    }

    @objc private func openCustomMoodPrompt() {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "自定义我的心情"
        alert.informativeText = "输入 1 个 Emoji（如 🥳、☕️），或最多 5 个英文字符（如 busy!、zzz）。留空将关闭心情状态。"
        alert.alertStyle = .informational
        alert.addButton(withTitle: "确定")
        alert.addButton(withTitle: "取消")

        let input = NSTextField(frame: NSRect(x: 0, y: 0, width: 240, height: 26))
        input.placeholderString = "例如：🥳 或 busy!"
        input.stringValue = myMoodEnabled ? myMoodValue : ""
        input.usesSingleLineMode = true
        alert.accessoryView = input
        alert.window.initialFirstResponder = input

        if alert.runModal() == .alertFirstButtonReturn {
            let raw = input.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
            if raw.isEmpty {
                clearMoodMenuItem()
                return
            }
            let valLit = jsStringLiteral(raw)
            webView.evaluateJavaScript("window.dotSetMood?.(\(valLit), \"\");") { [weak self] result, _ in
                if let dict = result as? [String: Any],
                   let ok = dict["ok"] as? Bool,
                   !ok {
                    let errMsg = (dict["error"] as? String) ?? "请输入 1 个 Emoji 或最多 5 个英文字符"
                    DispatchQueue.main.async {
                        self?.showInfoAlert(title: "格式不符合要求", message: errMsg)
                    }
                }
            }
        }
    }

    @objc private func resetRallyMenuItem() {
        webView.evaluateJavaScript("window.dotResetRally?.();", completionHandler: nil)
    }

    @objc private func resetRpsMenuItem() {
        webView.evaluateJavaScript("window.dotResetRps?.();", completionHandler: nil)
    }

    @objc private func resetDartsMenuItem() {
        webView.evaluateJavaScript("window.dotResetDarts?.();", completionHandler: nil)
    }

    @objc private func openCityPrompt() {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "设置我的城市"
        alert.informativeText = "输入你当前所在的城市（中英文均可，如：上海、北京、Tokyo），会自动获取实时天气并同步给 TA。"
        alert.alertStyle = .informational
        alert.addButton(withTitle: "确定")
        alert.addButton(withTitle: "取消")

        let input = NSTextField(frame: NSRect(x: 0, y: 0, width: 240, height: 26))
        input.placeholderString = "例如：上海"
        input.stringValue = myCity
        input.usesSingleLineMode = true
        alert.accessoryView = input
        alert.window.initialFirstResponder = input

        if alert.runModal() == .alertFirstButtonReturn {
            let raw = input.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !raw.isEmpty else { return }
            let lit = jsStringLiteral(raw)
            webView.evaluateJavaScript("window.dotSetMyCity?.(\(lit));", completionHandler: nil)
        }
    }

    @objc private func toggleShowPartnerMood() {
        let next = !showPartnerMood
        showPartnerMood = next
        Prefs.showPartnerMood = next
        webView.evaluateJavaScript("window.dotSetShowPartnerMood?.(\(next ? "true" : "false"));", completionHandler: nil)
    }

    @objc private func toggleReceiveThemeAnim() {
        let next = !receiveThemeAnim
        receiveThemeAnim = next
        Prefs.receiveThemeAnim = next
        webView.evaluateJavaScript("window.dotSetReceiveThemeAnim?.(\(next ? "true" : "false"));", completionHandler: nil)
    }

    @objc private func selectThemeMenuItem(_ sender: NSMenuItem) {
        guard let themeId = sender.representedObject as? String else { return }
        currentTheme = themeId
        Prefs.savedTheme = themeId
        let safeId = themeId.replacingOccurrences(of: "\"", with: "")
        webView.evaluateJavaScript("window.dotSetTheme?.(\"\(safeId)\");", completionHandler: nil)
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
