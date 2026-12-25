import Metal

/// Sends sunlight through the water to the wall. Each square of a net is a beam.

/// The same as `Sheet` in the shader.
private struct Sheet {
    var size: SIMD2<Float>
    var corner: SIMD2<Float>
    var span: SIMD2<Float>
    var time_s: Float
    var pixel_area: Float
}

private let _BANDS = list_bands(count: 7)
private let _SCALE: Float = 0.5
private let _SAMPLES = 4

final class SheetPass {
    private let program: any MTLRenderPipelineState
    /// The light behind the water. It has smaller copies.
    private(set) var light: any MTLTexture
    /// Four samples for each pixel, for thin lines of light. Their average goes to `light`.
    private var samples: any MTLTexture
    private var net: Net

    init(_ bench: Bench) throws {
        program = try bench.make_program("aim_beam", "add_beam", formats: [.rgba16Float], mix: .ADD, samples: _SAMPLES)
        light = try bench.make_texture(SIMD2(1, 1), format: .rgba16Float)
        samples = try bench.make_texture(SIMD2(1, 1), format: .rgba16Float, samples: _SAMPLES)
        net = try Net(columns: 1, rows: 1, bench: bench)
    }

    /// The net has one corner for each cell of the water.
    func resize(_ size: SIMD2<Float>, slopes: any MTLTexture, bench: Bench) throws {
        light = try bench.make_texture(size, scale: _SCALE, format: .rgba16Float, has_copies: true)
        samples = try bench.make_texture(size, scale: _SCALE, format: .rgba16Float, samples: _SAMPLES)
        net = try Net(columns: slopes.width - 1, rows: slopes.height - 1, bench: bench)
    }

    func draw(_ picture: Picture, size: SIMD2<Float>, margin_px: Float, slopes: any MTLTexture, buffer: any MTLCommandBuffer) {
        let sheet = Sheet(
            size: size,
            corner: SIMD2(repeating: -margin_px),
            span: size + 2 * margin_px,
            time_s: Float(picture.time_s),
            pixel_area: 1 / (_SCALE * _SCALE))
        buffer.paint(_make_layout()) { encoder in
            encoder.setRenderPipelineState(program)
            encoder.give(sheet, at: 0)
            encoder.give_all(picture.scene.numbers, at: 1)
            encoder.give_all(_BANDS, at: 2)
            encoder.setVertexTexture(slopes, index: 0)
            net.draw(on: encoder, count: _BANDS.count)
        }
        buffer.make_copies(of: light)
    }

    private func _make_layout() -> MTLRenderPassDescriptor {
        let layout = MTLRenderPassDescriptor()
        layout.colorAttachments[0].texture = samples
        layout.colorAttachments[0].resolveTexture = light
        layout.colorAttachments[0].loadAction = .clear
        layout.colorAttachments[0].storeAction = .multisampleResolve
        return layout
    }
}

/// A net of squares. The shader finds the place of each corner from its number, so the net has no list of places.
private struct Net {
    private let corners: any MTLBuffer
    private let corner_count: Int

    init(columns: Int, rows: Int, bench: Bench) throws {
        let stride = UInt32(columns + 1)
        let list = (0..<UInt32(columns * rows)).flatMap { index in
            let first = index + index / UInt32(columns)
            return [first, first + 1, first + stride, first + 1, first + stride + 1, first + stride]
        }
        guard let corners = bench.device.makeBuffer(bytes: list, length: list.count * MemoryLayout<UInt32>.stride) else { throw WallError.NO_MEMORY }
        self.corners = corners
        corner_count = list.count
    }

    /// Draws the net one time for each slice of light.
    func draw(on encoder: any MTLRenderCommandEncoder, count: Int) {
        encoder.drawIndexedPrimitives(
            type: .triangle, indexCount: corner_count, indexType: .uint32, indexBuffer: corners, indexBufferOffset: 0, instanceCount: count)
    }
}
