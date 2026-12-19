import AppKit
import Carbon.HIToolbox
import WebKit

let hotkey = (key: kVK_ANSI_Slash, mods: cmdKey | optionKey, combo: "cmd + alt - /")

let read = { (paths: [String]) in
  paths.lazy.compactMap { try? String(contentsOfFile: "\(NSHomeDirectory())/\($0)", encoding: .utf8) }.first ?? ""
}

func payload() -> String {
  let raw: [String: Any] = [
    "hotkey": hotkey.combo,
    "symbolic": CFPreferencesCopyAppValue("AppleSymbolicHotKeys" as CFString, "com.apple.symbolichotkeys" as CFString) as? [String: Any] ?? [:],
    "userKeys": UserDefaults.standard.dictionary(forKey: "NSUserKeyEquivalents") ?? [:],
    "skhd": read([".config/skhd/skhdrc", ".skhdrc"]),
    "yabai": read([".config/yabai/yabairc", ".yabairc"]),
  ]
  guard JSONSerialization.isValidJSONObject(raw), let data = try? JSONSerialization.data(withJSONObject: raw) else { return "{}" }
  return String(decoding: data, as: UTF8.self)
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
  }

  func toggle() { panel.isVisible ? hide() : show() }

  func hide() { panel.orderOut(nil) }

  func show() {
    let screen = NSScreen.screens.first { $0.frame.contains(NSEvent.mouseLocation) } ?? NSScreen.main!
    bounds = screen.visibleFrame.insetBy(dx: 16, dy: 16)
    panel.alphaValue = 0
    panel.setFrame(bounds, display: true)
    web.evaluateJavaScript("render(\(payload()))")
    panel.makeKeyAndOrderFront(nil)
  }

  func fit(_ size: [Double]) {
    guard panel.isVisible else { return }
    let w = min(ceil(size.first ?? .infinity), bounds.width), h = min(ceil(size.last ?? .infinity), bounds.height)
    panel.setFrame(NSRect(x: bounds.midX - w / 2, y: bounds.midY - h / 2, width: w, height: h), display: true)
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
