import MetalKit

/// The screen of the wall. It is behind the app.
final class WallView: MTKView {
    weak var stage: WallStage?
    private lazy var watcher = TouchWatcher(for: self) { [weak self] in self?.stage?.follow($0) }

    func prepare() {
        colorPixelFormat = SCREEN_FORMAT
        autoResizeDrawable = false
        // Without a colour space, a screen with more colours shows the wall too strong.
        (layer as? CAMetalLayer)?.colorspace = CGColorSpace(name: CGColorSpace.sRGB)
        _hide()
    }

    #if canImport(UIKit)
    var screen_ratio: CGFloat { window?.screen.scale ?? 1 }
    var screen_speed: Int { window?.screen.maximumFramesPerSecond ?? 60 }

    func ask_picture() {
        setNeedsDisplay()
    }

    /// A screen without a picture is black, so it shows only now.
    func appear(over fade_s: Double) {
        guard alpha == 0 else { return }
        UIView.animate(withDuration: fade_s) { self.alpha = 1 }
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        watcher.follow(window)
    }

    private func _hide() {
        isUserInteractionEnabled = false
        alpha = 0
    }
    #else
    var screen_ratio: CGFloat { window?.backingScaleFactor ?? 1 }
    var screen_speed: Int { window?.screen?.maximumFramesPerSecond ?? 60 }

    func ask_picture() {
        needsDisplay = true
    }

    /// A screen without a picture is black, so it shows only now.
    func appear(over fade_s: Double) {
        guard alphaValue == 0 else { return }
        NSAnimationContext.runAnimationGroup { context in
            context.duration = fade_s
            animator().alphaValue = 1
        }
    }

    override func hitTest(_ point: NSPoint) -> NSView? { nil }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        watcher.follow(window)
    }

    private func _hide() {
        alphaValue = 0
    }
    #endif
}
