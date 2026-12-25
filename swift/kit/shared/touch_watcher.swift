import Foundation

/// What a finger or a pointer does. Each place is in the view that watches.
enum TouchEvent {
    case PRESS(CGPoint)
    case MOVE(CGPoint, distance: Double)
}

/// Sees the touches in the window of a view, and takes none of them. So all buttons and lists work as before.

#if canImport(UIKit)
import UIKit.UIGestureRecognizerSubclass

final class TouchWatcher: UIGestureRecognizer {
    private weak var origin: UIView?
    private let report: (TouchEvent) -> Void

    init(for origin: UIView, report: @escaping (TouchEvent) -> Void) {
        self.origin = origin
        self.report = report
        super.init(target: nil, action: nil)
        cancelsTouchesInView = false
        delaysTouchesEnded = false
    }

    /// Call it when the view goes to a window, or leaves it.
    func follow(_ window: UIWindow?) {
        view?.removeGestureRecognizer(self)
        window?.addGestureRecognizer(self)
    }

    override func canPrevent(_ other: UIGestureRecognizer) -> Bool { false }
    override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let touch = touches.first else { return }
        report(.PRESS(touch.location(in: origin)))
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let touch = touches.first else { return }
        let (from, to) = (touch.previousLocation(in: origin), touch.location(in: origin))
        report(.MOVE(to, distance: hypot(to.x - from.x, to.y - from.y)))
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        _end(event)
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
        _end(event)
    }

    /// The last finger is away, so the next touch is a new one.
    private func _end(_ event: UIEvent) {
        let is_over = event.allTouches?.allSatisfy { $0.phase == .ended || $0.phase == .cancelled } ?? true
        if is_over { state = .failed }
    }
}
#else
import AppKit

@MainActor
final class TouchWatcher {
    private weak var origin: NSView?
    private let report: (TouchEvent) -> Void
    private var monitor: Any?

    init(for origin: NSView, report: @escaping (TouchEvent) -> Void) {
        self.origin = origin
        self.report = report
    }

    /// Call it when the view goes to a window, or leaves it.
    func follow(_ window: NSWindow?) {
        if let monitor { NSEvent.removeMonitor(monitor) }
        monitor = window == nil ? nil : _watch()
        window?.acceptsMouseMovedEvents = true
    }

    private func _watch() -> Any? {
        NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .leftMouseDragged, .mouseMoved]) { [weak self] event in
            self?._report(event)
            return event
        }
    }

    private func _report(_ event: NSEvent) {
        guard let origin, event.window === origin.window else { return }
        let place = origin.convert(event.locationInWindow, from: nil)
        let from_top = CGPoint(x: place.x, y: origin.isFlipped ? place.y : origin.bounds.height - place.y)
        report(event.type == .leftMouseDown ? .PRESS(from_top) : .MOVE(from_top, distance: hypot(event.deltaX, event.deltaY)))
    }
}
#endif
