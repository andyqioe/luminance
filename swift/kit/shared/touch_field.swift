import SwiftUI

/// Tells where a person touches these views. The views still get the touches.
struct TouchField {
    let report: (TouchEvent) -> Void
}

#if canImport(UIKit)
extension TouchField: UIViewRepresentable {
    func makeUIView(context: Context) -> TouchView { TouchView() }
    func updateUIView(_ view: TouchView, context: Context) { view.report = report }
}

final class TouchView: UIView {
    var report: (TouchEvent) -> Void = { _ in }
    private lazy var watcher = TouchWatcher(for: self) { [weak self] in self?.report($0) }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        isUserInteractionEnabled = false
        watcher.follow(window)
    }
}
#else
extension TouchField: NSViewRepresentable {
    func makeNSView(context: Context) -> TouchView { TouchView() }
    func updateNSView(_ view: TouchView, context: Context) { view.report = report }
}

final class TouchView: NSView {
    var report: (TouchEvent) -> Void = { _ in }
    private lazy var watcher = TouchWatcher(for: self) { [weak self] in self?.report($0) }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        watcher.follow(window)
    }

    override func hitTest(_ point: NSPoint) -> NSView? { nil }
}
#endif
