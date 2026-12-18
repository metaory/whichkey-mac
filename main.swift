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

  func applicationDidFinishLaunching(_: Notification) {
    let dir = Bundle.main.resourceURL!.appending(path: "web")
    web.configuration.userContentController.add(self, name: "hide")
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
    let f = screen.visibleFrame
    panel.setFrame(f.insetBy(dx: f.width * 0.1, dy: f.height * 0.1), display: true)
    web.evaluateJavaScript("render(\(payload()))")
    panel.makeKeyAndOrderFront(nil)
  }

  func windowDidResignKey(_: Notification) { hide() }

  func userContentController(_: WKUserContentController, didReceive _: WKScriptMessage) { hide() }
}

let app = App()
var ref: EventHotKeyRef?
var spec = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
InstallEventHandler(GetApplicationEventTarget(), { _, _, _ in app.toggle(); return noErr }, 1, &spec, nil, nil)
RegisterEventHotKey(UInt32(hotkey.key), UInt32(hotkey.mods), EventHotKeyID(signature: 0x574B_4559, id: 1), GetApplicationEventTarget(), 0, &ref)

NSApplication.shared.delegate = app
NSApp.setActivationPolicy(.accessory)
NSApp.run()
