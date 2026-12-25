import Metal

/// Paints the wall one time, with many strokes of a brush.

/// The same as `Coat` in the shader.
private struct Coat {
    var size: SIMD2<Float> = .zero
    var columns: Float = 1
    var step_px: Float = 1
    var length_px: Float
    /// As a share of the length.
    var width: Float
    var seed: Float
    /// How much the colour of a stroke can differ.
    var jitter: Float
    var opacity: Float
    var layer: Float = 0

    /// Takes the number of strokes that cover one place.
    func fit(_ size: SIMD2<Float>, cover: Float, design: Design) -> (coat: Coat, stroke_count: Int) {
        var coat = self
        coat.size = size
        coat.length_px *= Float(design[.DAYLIGHT_STROKE_LENGTH])
        coat.width *= Float(design[.DAYLIGHT_STROKE_WIDTH])
        coat.jitter *= Float(design[.DAYLIGHT_STROKE_JITTER])
        coat.opacity = min(1, opacity * Float(design[.DAYLIGHT_STROKE_OPACITY]))
        coat.step_px = coat.length_px * (coat.width / (cover * Float(design[.DAYLIGHT_STROKE_COVER]))).squareRoot()
        let counts = ((size + 2 * coat.length_px) / coat.step_px).rounded(.up)
        coat.columns = counts.x
        return (coat, Int(counts.x * counts.y))
    }
}

/// Large strokes first, and small ones on top.
private let _COATS: [(coat: Coat, cover: Float)] = [
    (Coat(length_px: 280, width: 0.34, seed: 280, jitter: 0.6, opacity: 0.9), 4),
    (Coat(length_px: 150, width: 0.26, seed: 150, jitter: 1, opacity: 0.6), 2.6),
    (Coat(length_px: 90, width: 0.17, seed: 90, jitter: 1.5, opacity: 0.5), 1.3),
]
private let _LAYER_COUNT = 6
private let _FORMATS: [MTLPixelFormat] = [.rgba8Unorm_srgb, .rgba16Float]

final class PaintPass {
    private let ground_program: any MTLRenderPipelineState
    private let stroke_program: any MTLRenderPipelineState
    private(set) var pigment: any MTLTexture
    /// How far the middle of its stroke is from each pixel, and the height of the paint.
    private(set) var strokes: any MTLTexture
    private var size = SIMD2<Float>(1, 1)

    init(_ bench: Bench) throws {
        ground_program = try bench.make_program("cover", "paint_ground", formats: _FORMATS)
        stroke_program = try bench.make_program("place_stroke", "paint_stroke", formats: _FORMATS, mix: .COVER)
        pigment = try bench.make_texture(size, format: _FORMATS[0])
        strokes = try bench.make_texture(size, format: _FORMATS[1])
    }

    func resize(_ size: SIMD2<Float>, bench: Bench) throws {
        pigment = try bench.make_texture(size, format: _FORMATS[0])
        strokes = try bench.make_texture(size, format: _FORMATS[1])
        self.size = size
    }

    func draw(_ scene: WallScene, buffer: any MTLCommandBuffer) {
        buffer.paint(on: [pigment, strokes]) { encoder in
            encoder.setVertexBytes(&size, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
            encoder.setFragmentBytes(scene.paints, length: MemoryLayout<SIMD4<Float>>.stride * scene.paints.count, index: 0)
            encoder.give_all(scene.numbers, at: 1)
            encoder.cover(with: ground_program)

            encoder.setRenderPipelineState(stroke_program)
            encoder.give_all(scene.paints, at: 0)
            _COATS.forEach { _draw_coat($0.coat.fit(size, cover: $0.cover, design: scene.design), on: encoder) }
        }
    }

    private func _draw_coat(_ fitted: (coat: Coat, stroke_count: Int), on encoder: any MTLRenderCommandEncoder) {
        var coat = fitted.coat
        for layer in 0..<_LAYER_COUNT {
            coat.layer = Float(layer)
            encoder.give(coat, at: 2)
            encoder.drawPrimitives(type: .triangleStrip, vertexStart: 0, vertexCount: 4, instanceCount: fitted.stroke_count)
        }
    }
}
