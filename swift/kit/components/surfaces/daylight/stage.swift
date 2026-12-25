import MetalKit
import SwiftUI

/// Keeps the wall in step with the app: size, design, touch and time.

/// After a touch, the water moves at the full speed of the screen for this time.
private let _RIPPLE_LIFE_S = 2.6
/// After a pause, the water goes on from where it was. So one picture moves it by this time at most.
private let _LONGEST_FRAME_S = 0.05
/// A fast finger has the force of this many px of movement, and not more.
private let _TRAIL_LIMIT_PX = 37.5
private let _FADE_S = 0.5

/// The computer gets this many pictures to show that it is too slow. Then each px of the wall gets fewer pixels.
private let _WATCH_COUNT = 24
private let _RATIO_STEP = 0.75
private let _LEAST_RATIO = 0.7

@MainActor
final class WallStage: NSObject, MTKViewDelegate {
    let view: WallView
    private let renderer: Renderer?
    private var scene: WallScene?
    private var is_moving = false
    private var touch: Touch?
    private var touched_s = -Double.infinity
    private var time_s = 0.0
    private var last_s = CACurrentMediaTime()
    private var ratio_limit = Double.infinity
    private var slow_count = 0

    override init() {
        renderer = try? Renderer()
        view = WallView(frame: .zero, device: renderer?.device)
        super.init()
        view.delegate = self
        view.stage = self
        view.prepare()
    }

    /// Shows a new design, or lets the water stand or move.
    func show(_ scene: WallScene, is_moving: Bool) {
        self.scene = scene
        self.is_moving = is_moving
        view.enableSetNeedsDisplay = !is_moving
        view.isPaused = !is_moving
        view.ask_picture()
    }

    /// A press pushes the water down, and a movement pulls a line through it.
    func follow(_ event: TouchEvent) {
        guard let design = scene?.design else { return }
        switch event {
        case .PRESS(let place): _push(at: place, force: design[.DAYLIGHT_PRESS_FORCE])
        case .MOVE(let place, let distance): _push(at: place, force: min(_TRAIL_LIMIT_PX, distance) * design[.DAYLIGHT_TRAIL_FORCE])
        }
    }

    private func _push(at place: CGPoint, force: Double) {
        guard is_moving, view.bounds.contains(place), let scene else { return }
        touch = Touch(place: SIMD2(Float(place.x), Float(place.y)), reach: Float(scene.design[.DAYLIGHT_FINGER_PX]), force: -Float(force))
        touched_s = CACurrentMediaTime()
    }

    func mtkView(_ view: MTKView, drawableSizeWillChange size: CGSize) {
        self.view.ask_picture()
    }

    func draw(in view: MTKView) {
        let now_s = CACurrentMediaTime()
        let elapsed_s = is_moving ? min(now_s - last_s, _LONGEST_FRAME_S) : 0
        last_s = now_s
        guard let scene, view.bounds.width >= 1, view.bounds.height >= 1 else { return }

        _fit_screen(to: scene.design)
        _fit_speed(to: scene.design, now_s: now_s)
        time_s += elapsed_s * scene.design[.DAYLIGHT_PACE]
        _draw(Picture(scene: scene, time_s: time_s, frame_s: elapsed_s, touch: touch))
        touch = nil
    }

    private func _draw(_ picture: Picture) {
        guard let renderer, let buffer = renderer.make_buffer(), let screen = view.currentDrawable else { return }
        let size = SIMD2(Float(view.bounds.width.rounded()), Float(view.bounds.height.rounded()))
        do {
            try renderer.draw(picture, size: size, on: screen.texture, buffer: buffer)
        } catch {
            return
        }
        let planned_s = 1 / Double(view.preferredFramesPerSecond)
        buffer.addCompletedHandler { [weak self] done in
            let work_s = done.gpuEndTime - done.gpuStartTime
            Task { @MainActor in self?._watch_speed(is_slow: work_s > planned_s) }
        }
        buffer.present(screen)
        buffer.commit()
        view.appear(over: _FADE_S)
    }

    /// The most pixels for each px come from the design, from the screen, and from the speed of the computer.
    private func _fit_screen(to design: Design) {
        let ratio = min(design[.DAYLIGHT_PIXEL_RATIO], view.screen_ratio, ratio_limit)
        let size = CGSize(width: (view.bounds.width * ratio).rounded(), height: (view.bounds.height * ratio).rounded())
        if view.drawableSize != size { view.drawableSize = size }
    }

    private func _fit_speed(to design: Design, now_s: Double) {
        let has_ripples = now_s - touched_s < _RIPPLE_LIFE_S
        let speed = has_ripples ? view.screen_speed : Int(design[.DAYLIGHT_FRAME_RATE])
        if view.preferredFramesPerSecond != speed { view.preferredFramesPerSecond = speed }
    }

    /// Makes the picture smaller when the computer is too slow for it.
    private func _watch_speed(is_slow: Bool) {
        slow_count = is_slow ? slow_count + 1 : 0
        guard slow_count >= _WATCH_COUNT else { return }
        slow_count = 0
        let ratio = view.drawableSize.width / max(1, view.bounds.width)
        ratio_limit = max(_LEAST_RATIO, ratio * _RATIO_STEP)
    }
}
