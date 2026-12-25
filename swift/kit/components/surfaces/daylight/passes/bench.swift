import Metal

/// Makes the textures and the programs of the passes.
struct Bench {
    let device: any MTLDevice
    private let library: any MTLLibrary

    /// Fails when the computer has no graphics processor, or when the package was not made by Xcode.
    init() throws {
        guard let device = MTLCreateSystemDefaultDevice() else { throw WallError.NO_DEVICE }
        self.device = device
        library = try device.makeDefaultLibrary(bundle: .module)
    }

    func make_texture(_ size: SIMD2<Float>, scale: Float = 1, format: MTLPixelFormat, has_copies: Bool = false, samples: Int = 1) throws -> any MTLTexture {
        let width = max(1, Int((size.x * scale).rounded()))
        let height = max(1, Int((size.y * scale).rounded()))
        let layout = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: format, width: width, height: height, mipmapped: has_copies)
        layout.usage = [.renderTarget, .shaderRead]
        layout.storageMode = .private
        layout.sampleCount = samples
        layout.textureType = samples > 1 ? .type2DMultisample : .type2D
        guard let texture = device.makeTexture(descriptor: layout) else { throw WallError.NO_MEMORY }
        return texture
    }

    func make_program(_ vertex: String, _ fragment: String, formats: [MTLPixelFormat], mix: MixKind = .NONE, samples: Int = 1) throws -> any MTLRenderPipelineState {
        let layout = MTLRenderPipelineDescriptor()
        layout.vertexFunction = library.makeFunction(name: vertex)
        layout.fragmentFunction = library.makeFunction(name: fragment)
        layout.rasterSampleCount = samples
        for (index, format) in formats.enumerated() {
            layout.colorAttachments[index].pixelFormat = format
            mix.set(layout.colorAttachments[index])
        }
        return try device.makeRenderPipelineState(descriptor: layout)
    }
}

enum WallError: Error {
    case NO_DEVICE, NO_MEMORY
}

/// How new paint goes on the paint that is there.
enum MixKind {
    /// It takes its place.
    case NONE
    /// It covers it, by the amount in its alpha.
    case COVER
    /// It adds light.
    case ADD

    func set(_ target: MTLRenderPipelineColorAttachmentDescriptor) {
        target.isBlendingEnabled = self != .NONE
        switch self {
        case .NONE: return
        case .COVER: _set_factors(target, source: .sourceAlpha, target: .oneMinusSourceAlpha)
        case .ADD: _set_factors(target, source: .one, target: .one)
        }
    }

    private func _set_factors(_ attachment: MTLRenderPipelineColorAttachmentDescriptor, source: MTLBlendFactor, target: MTLBlendFactor) {
        attachment.sourceRGBBlendFactor = source
        attachment.sourceAlphaBlendFactor = source
        attachment.destinationRGBBlendFactor = target
        attachment.destinationAlphaBlendFactor = target
    }
}

extension MTLCommandBuffer {
    /// Paints on textures. All of the old picture goes away.
    func paint(on targets: [any MTLTexture], draw: (any MTLRenderCommandEncoder) -> Void) {
        let layout = MTLRenderPassDescriptor()
        for (index, target) in targets.enumerated() {
            layout.colorAttachments[index].texture = target
            layout.colorAttachments[index].loadAction = .clear
            layout.colorAttachments[index].storeAction = .store
        }
        paint(layout, draw: draw)
    }

    func paint(_ layout: MTLRenderPassDescriptor, draw: (any MTLRenderCommandEncoder) -> Void) {
        guard let encoder = makeRenderCommandEncoder(descriptor: layout) else { return }
        draw(encoder)
        encoder.endEncoding()
    }

    /// Makes the smaller copies of a texture, for a wide blur.
    func make_copies(of texture: any MTLTexture) {
        guard let encoder = makeBlitCommandEncoder() else { return }
        encoder.generateMipmaps(for: texture)
        encoder.endEncoding()
    }
}

extension MTLRenderCommandEncoder {
    /// Gives a value to the vertex shader and to the fragment shader.
    func give<Value>(_ value: Value, at index: Int) {
        withUnsafeBytes(of: value) { _give($0, at: index) }
    }

    func give_all<Value>(_ values: [Value], at index: Int) {
        values.withUnsafeBytes { _give($0, at: index) }
    }

    /// Draws one triangle that covers the full target.
    func cover(with program: any MTLRenderPipelineState) {
        setRenderPipelineState(program)
        drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
    }

    private func _give(_ bytes: UnsafeRawBufferPointer, at index: Int) {
        guard let start = bytes.baseAddress else { return }
        setVertexBytes(start, length: bytes.count, index: index)
        setFragmentBytes(start, length: bytes.count, index: index)
    }
}
