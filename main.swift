import AppKit
import Carbon.HIToolbox
import WebKit

let hotkey = (key: kVK_ANSI_Slash, mods: cmdKey | optionKey, combo: "cmd + alt - /")
let home = NSHomeDirectory()
let xdg = ProcessInfo.processInfo.environment["XDG_CONFIG_HOME"] ?? "\(home)/.config"
let bins = ["/opt/homebrew/bin", "/usr/local/bin", "/opt/local/bin"]
let cacheDir = "\(home)/Library/Caches/dev.whichkey"
let cachePath = "\(cacheDir)/payload.json"

let read = { (path: String) in (try? String(contentsOfFile: path, encoding: .utf8)) ?? "" }
let exe = { (name: String) in bins.map { "\($0)/\(name)" }.first { FileManager.default.isExecutableFile(atPath: $0) } }
let live = { (name: String) in NSWorkspace.shared.runningApplications.contains { $0.executableURL?.lastPathComponent == name } }
let has = { (name: String) in exe(name) != nil || live(name) }

func first(_ paths: [String]) -> String { paths.first { FileManager.default.fileExists(atPath: $0) } ?? "" }

func slurp(_ path: String, _ seen: inout Set<String>) -> String {
  let real = (path as NSString).standardizingPath
  guard !path.isEmpty, seen.insert(real).inserted else { return "" }
  let text = read(real)
  let dir = (real as NSString).deletingLastPathComponent
  let loads = text.split(separator: "\n").compactMap { line -> String? in
    let t = line.trimmingCharacters(in: .whitespaces)
    guard t.hasPrefix(".load") else { return nil }
    let name = t.dropFirst(5).trimmingCharacters(in: .whitespaces).trimmingCharacters(in: CharacterSet(charactersIn: "\"'"))
    return name.hasPrefix("/") ? name : "\(dir)/\(name)"
  }
  return ([text] + loads.map { slurp($0, &seen) }).joined(separator: "\n")
}

func query(_ bin: String, _ key: String) -> String {
  let p = Process()
  let out = Pipe()
  p.executableURL = URL(fileURLWithPath: bin)
  p.arguments = ["-m", "config", key]
  p.standardOutput = out
  p.standardError = FileHandle.nullDevice
  guard (try? p.run()) != nil else { return "" }
  p.waitUntilExit()
  return String(data: out.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8)?
    .trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
}

func payload() -> String {
  var seen = Set<String>()
  let mouse = ["mouse_modifier", "mouse_action1", "mouse_action2", "mouse_drop_action"]
  let yabaiBin = exe("yabai")
  let skhdPath = first(["\(xdg)/skhd/skhdrc", "\(home)/.config/skhd/skhdrc", "\(home)/.skhdrc"])
  let yabaiPath = first(["\(xdg)/yabai/yabairc", "\(home)/.config/yabai/yabairc", "\(home)/.yabairc"])
  let liveMouse = live("yabai") && yabaiBin != nil ? mouse.map { ($0, query(yabaiBin!, $0)) }.filter { !$0.1.isEmpty } : []
  let raw: [String: Any] = [
    "hotkey": hotkey.combo,
    "symbolic": CFPreferencesCopyAppValue("AppleSymbolicHotKeys" as CFString, "com.apple.symbolichotkeys" as CFString) as? [String: Any] ?? [:],
    "userKeys": UserDefaults.standard.dictionary(forKey: "NSUserKeyEquivalents") ?? [:],
    "hasSkhd": has("skhd") && !skhdPath.isEmpty,
    "hasYabai": has("yabai"),
    "skhd": has("skhd") ? slurp(skhdPath, &seen) : "",
    "yabai": has("yabai") ? read(yabaiPath) : "",
    "yabaiLive": Dictionary(uniqueKeysWithValues: liveMouse),
  ]
  guard JSONSerialization.isValidJSONObject(raw), let data = try? JSONSerialization.data(withJSONObject: raw, options: [.sortedKeys]) else { return "{}" }
  return String(decoding: data, as: UTF8.self)
}

func loadCache() -> String {
  let text = read(cachePath)
  guard let data = text.data(using: .utf8), (try? JSONSerialization.jsonObject(with: data)) != nil else { return "" }
  return text
}

func saveCache(_ json: String) {
  try? FileManager.default.createDirectory(atPath: cacheDir, withIntermediateDirectories: true)
  try? json.write(toFile: cachePath, atomically: true, encoding: .utf8)
}

var cached = loadCache()

func remember(_ json: String) {
  cached = json
  saveCache(json)
}

final class Panel: NSPanel {
  override var canBecomeKey: Bool { true }
}

final class App: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler {
  let panel = Panel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
  let web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
  var bounds = NSRect.zero

  func applicationDidFinishLaunching(_: Notification) {
    let dir = Bundle.main.resourceURL!.appending(path: "web")
    ["hide", "fit"].forEach { web.configuration.userContentController.add(self, name: $0) }
    web.setValue(false, forKey: "drawsBackground")
    web.loadFileURL(dir.appending(path: "index.html"), allowingReadAccessTo: dir)
    panel.contentView = web
    panel.isOpaque = false
    panel.backgroundColor = .clear
    panel.level = .floating
    panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
    panel.delegate = self
    refresh(false)
  }

  func toggle() { panel.isVisible ? hide() : show() }

  func hide() { panel.orderOut(nil) }

  func paint(_ json: String, _ reset: Bool) {
    web.evaluateJavaScript("render(\(json), \(reset))")
  }

  func refresh(_ showPanel: Bool) {
    DispatchQueue.global(qos: .userInitiated).async {
      let next = payload()
      DispatchQueue.main.async {
        guard next != "{}" else { return }
        let changed = next != cached
        remember(next)
        if showPanel && self.panel.isVisible && changed { self.paint(next, false) }
      }
    }
  }

  func show() {
    let screen = NSScreen.screens.first { $0.frame.contains(NSEvent.mouseLocation) } ?? NSScreen.main!
    let frame = screen.visibleFrame
    let wide = frame.width / frame.height > 16.0 / 9.0
    let w = wide ? frame.height * 16.0 / 9.0 : frame.width
    let h = wide ? frame.height : frame.width * 9.0 / 16.0
    bounds = NSRect(x: frame.midX - w / 2, y: frame.midY - h / 2, width: w, height: h)
    panel.alphaValue = 0
    panel.setFrame(bounds, display: true)
    let hit = !cached.isEmpty
    if !hit {
      let next = payload()
      if next != "{}" { remember(next) }
    }
    paint(cached.isEmpty ? "{}" : cached, true)
    panel.makeKeyAndOrderFront(nil)
    if hit { refresh(true) }
  }

  func fit(_: [Double]) {
    guard panel.isVisible else { return }
    panel.setFrame(bounds, display: true)
    panel.alphaValue = 1
  }

  func windowDidResignKey(_: Notification) { hide() }

  func userContentController(_: WKUserContentController, didReceive message: WKScriptMessage) {
    message.name == "fit" ? fit(message.body as? [Double] ?? []) : hide()
  }
}

let app = App()
var ref: EventHotKeyRef?
var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
InstallEventHandler(GetApplicationEventTarget(), { _, _, _ in app.toggle(); return noErr }, 1, &spec, nil, nil)
RegisterEventHotKey(UInt32(hotkey.key), UInt32(hotkey.mods), EventHotKeyID(signature: 0x574B_4559, id: 1), GetApplicationEventTarget(), 0, &ref)

NSApplication.shared.delegate = app
NSApp.setActivationPolicy(.accessory)
NSApp.run()
