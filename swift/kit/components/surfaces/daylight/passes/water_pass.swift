import Metal

/// A sheet of water between the sun and the wall. The wave equation moves the ripples, and the wind keeps some long waves.

/// A finger on the water.
struct Touch {
    var place: SIMD2<Float>
    /// The width of the finger, in px.
    var reach: Float
    var force: Float
}

/// The same as `WaterStep` in the shader.
private struct WaterStep {
    var size: SIMD2<Float>
    var step_s: Float
    var pull: Float
    var drag: Float
    var reach: Float
    var finger: SIMD2<Float>
    var force: Float
    var cell_px: Float
}

private let _WAVE_LIMIT = 12
private let _STEP_S = 1.0 / 120
/// In one step, a ring must cross less than one cell. If not, the numbers grow without end.
private let _CELL_LIMIT = 0.7
private let _NO_TOUCH = Touch(place: .zero, reach: 1, force: 0)
private let _FULL_TURN = 2 * Double.pi

/// One long wave.
private struct Wave {
    let right: Double
    let down: Double
    /// Radians for each px.
    let number: Double
    /// Radians for each second. Long waves are faster, as on real water.
    let turn: Double
    let height: Double

    /// A wind from one side makes waves of many lengths. The golden ratio spreads them evenly.
    init(index: Int, design: Design) {
        let place = Double(index)
        let spread = (place * 0.618034).truncatingRemainder(dividingBy: 1)
        let side = (place * 0.754878).truncatingRemainder(dividingBy: 1) - 0.5
        let angle = (design[.DAYLIGHT_WIND_ANGLE] + side * design[.DAYLIGHT_WIND_SPREAD]) * .pi / 180
        right = cos(angle)
        down = sin(angle)
        number = _FULL_TURN / (design[.DAYLIGHT_WAVE_PX] * pow(2, spread * design[.DAYLIGHT_WAVE_RANGE]))
        turn = sqrt(design[.DAYLIGHT_GRAVITY] * number + design[.DAYLIGHT_SKIN] * pow(number, 3))
        let is_shown = place < design[.DAYLIGHT_WAVE_COUNT]
        height = is_shown ? 0.0265 * design[.DAYLIGHT_FLOW] / number / (0.55 + spread) : 0
    }

    func write(phase: Double) -> SIMD4<Float> {
        SIMD4(Float(right * number), Float(down * number), Float(phase), Float(height))
    }
}

final class WaterPass {
    private let step_program: any MTLRenderPipelineState
    private let slope_program: any MTLRenderPipelineState
    /// The height and the speed of each cell, now and after the next step.
    private var now: any MTLTexture
    private var next: any MTLTexture
    /// How much the water rises at each place, for each px.
    private(set) var slopes: any MTLTexture
    /// The size of the sheet of water, in px.
    private var size = SIMD2<Float>(1, 1)
    private var cell_px = 1.0
    private var is_new = true
    private var rest_s = 0.0
    private var time_s = 0.0
    /// A fast screen can have a picture without a step, so a touch waits for the next step.
    private var push: Touch?
    /// The place of each long wave in its turn, at this time. So a wave does not jump when a number changes.
    private var phases = (0..<_WAVE_LIMIT).map { Double($0) * 2.399963 }

    init(_ bench: Bench) throws {
        step_program = try bench.make_program("cover", "step_water", formats: [.rg32Float])
        slope_program = try bench.make_program("cover", "find_slopes", formats: [.rgba16Float])
        now = try bench.make_texture(size, format: .rg32Float)
        next = try bench.make_texture(size, format: .rg32Float)
        slopes = try bench.make_texture(size, format: .rgba16Float)
    }

    func resize(_ size: SIMD2<Float>, cell_px: Double, bench: Bench) throws {
        let scale = Float(1 / cell_px)
        now = try bench.make_texture(size, scale: scale, format: .rg32Float)
        next = try bench.make_texture(size, scale: scale, format: .rg32Float)
        slopes = try bench.make_texture(size, scale: scale, format: .rgba16Float)
        self.size = size
        self.cell_px = cell_px
        is_new = true
    }

    /// Moves the water. A touch pushes it down one time.
    func move(_ frame_s: Double, touch: Touch?, design: Design, buffer: any MTLCommandBuffer) {
        if is_new { buffer.paint(on: [now]) { _ in } }
        is_new = false
        rest_s += frame_s
        push = touch ?? push
        while rest_s >= _STEP_S {
            _take_step(push ?? _NO_TOUCH, design: design, buffer: buffer)
            push = nil
            rest_s -= _STEP_S
        }
    }

    /// Works out the slope of the water at each place, with the long waves at this time.
    func draw(at time_s: Double, design: Design, buffer: any MTLCommandBuffer) {
        let elapsed_s = time_s - self.time_s
        self.time_s = time_s
        let waves = (0..<_WAVE_LIMIT).map { Wave(index: $0, design: design) }
        phases = zip(phases, waves).map { phase, wave in (phase - wave.turn * elapsed_s).truncatingRemainder(dividingBy: _FULL_TURN) }
        buffer.paint(on: [slopes]) { encoder in
            encoder.give(_make_step(_NO_TOUCH, design: design), at: 0)
            encoder.give_all(zip(waves, phases).map { wave, phase in wave.write(phase: phase) }, at: 1)
            encoder.setFragmentTexture(now, index: 0)
            encoder.cover(with: slope_program)
        }
    }

    private func _take_step(_ touch: Touch, design: Design, buffer: any MTLCommandBuffer) {
        buffer.paint(on: [next]) { encoder in
            encoder.give(_make_step(touch, design: design), at: 0)
            encoder.setFragmentTexture(now, index: 0)
            encoder.cover(with: step_program)
        }
        swap(&now, &next)
    }

    private func _make_step(_ touch: Touch, design: Design) -> WaterStep {
        let cells_s = min(design[.DAYLIGHT_RIPPLE_SPEED] / cell_px, _CELL_LIMIT / _STEP_S)
        return WaterStep(
            size: size,
            step_s: Float(_STEP_S),
            pull: Float(cells_s * cells_s),
            drag: Float(design[.DAYLIGHT_RIPPLE_DRAG]),
            reach: touch.reach,
            finger: touch.place,
            force: touch.force,
            cell_px: Float(cell_px))
    }
}
