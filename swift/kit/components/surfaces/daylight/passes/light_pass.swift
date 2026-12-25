import Metal

/// Brings the light of the water and the paint of the wall together.
final class LightPass {
    private let brush_program: any MTLRenderPipelineState
    private let wall_program: any MTLRenderPipelineState
    /// The light on the wall, with the form of the strokes. It has smaller copies.
    private var light: any MTLTexture

    init(_ bench: Bench) throws {
        brush_program = try bench.make_program("cover", "brush_light", formats: [.rgba16Float])
        wall_program = try bench.make_program("cover", "light_wall", formats: [SCREEN_FORMAT])
        light = try bench.make_texture(SIMD2(1, 1), format: .rgba16Float)
    }

    func resize(_ size: SIMD2<Float>, bench: Bench) throws {
        light = try bench.make_texture(size, scale: 0.75, format: .rgba16Float, has_copies: true)
    }

    /// Paints the light of the water with the strokes of the wall.
    func brush(_ scene: WallScene, size: SIMD2<Float>, sheet: any MTLTexture, strokes: any MTLTexture, buffer: any MTLCommandBuffer) {
        buffer.paint(on: [light]) { encoder in
            encoder.give(size, at: 0)
            encoder.give_all(scene.numbers, at: 1)
            encoder.setFragmentTextures([sheet, strokes], range: 0..<2)
            encoder.cover(with: brush_program)
        }
        buffer.make_copies(of: light)
    }

    /// Shows the wall in its light.
    func draw(_ scene: WallScene, size: SIMD2<Float>, paint: PaintPass, on screen: any MTLTexture, buffer: any MTLCommandBuffer) {
        buffer.paint(on: [screen]) { encoder in
            encoder.give(size, at: 0)
            encoder.give_all(scene.numbers, at: 1)
            encoder.give(scene.lamps, at: 2)
            encoder.setFragmentTextures([light, paint.strokes, paint.pigment], range: 0..<3)
            encoder.cover(with: wall_program)
        }
    }
}
