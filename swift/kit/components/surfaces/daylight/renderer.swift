import Metal

/// The colours of the picture are ready for a screen, so the format does not change them.
let SCREEN_FORMAT = MTLPixelFormat.bgra8Unorm

/// The water is larger than the stage, because the light comes from the side.
private let _MARGIN_PX: Float = 150

struct Picture {
    let scene: WallScene
    let time_s: Double
    /// The time from the last picture to this one.
    let frame_s: Double
    var touch: Touch?
}

/// Paints one picture. The order is the way of the light: water, wall, and then the eye.
final class Renderer {
    private let bench: Bench
    private let queue: any MTLCommandQueue
    private let water: WaterPass
    private let sheet: SheetPass
    private let paint: PaintPass
    private let light: LightPass
    private var size = SIMD2<Float>(1, 1)
    /// What the textures and the strokes were made for.
    private var frame_key: [Double] = []
    private var paint_key: PaintKey?

    init() throws {
        bench = try Bench()
        guard let queue = bench.device.makeCommandQueue() else { throw WallError.NO_DEVICE }
        self.queue = queue
        water = try WaterPass(bench)
        sheet = try SheetPass(bench)
        paint = try PaintPass(bench)
        light = try LightPass(bench)
    }

    var device: any MTLDevice { bench.device }

    func make_buffer() -> (any MTLCommandBuffer)? {
        queue.makeCommandBuffer()
    }

    /// Paints on a texture with any number of pixels. The size is the size of the stage in px.
    func draw(_ picture: Picture, size: SIMD2<Float>, on screen: any MTLTexture, buffer: any MTLCommandBuffer) throws {
        let design = picture.scene.design
        try _fit(size, cell_px: design[.DAYLIGHT_CELL_PX])
        _paint_strokes(picture.scene, buffer: buffer)

        var touch = picture.touch
        touch?.place += _MARGIN_PX
        water.move(picture.frame_s, touch: touch, design: design, buffer: buffer)
        water.draw(at: picture.time_s, design: design, buffer: buffer)
        sheet.draw(picture, size: size, margin_px: _MARGIN_PX, slopes: water.slopes, buffer: buffer)
        light.brush(picture.scene, size: size, sheet: sheet.light, strokes: paint.strokes, buffer: buffer)
        light.draw(picture.scene, size: size, paint: paint, on: screen, buffer: buffer)
    }

    /// Makes the textures again for a new size of the stage.
    private func _fit(_ size: SIMD2<Float>, cell_px: Double) throws {
        let frame_key = [Double(size.x), Double(size.y), cell_px]
        if frame_key == self.frame_key { return }
        try water.resize(size + 2 * _MARGIN_PX, cell_px: cell_px, bench: bench)
        try sheet.resize(size, slopes: water.slopes, bench: bench)
        try paint.resize(size, bench: bench)
        try light.resize(size, bench: bench)
        self.size = size
        self.frame_key = frame_key
        paint_key = nil
    }

    /// The strokes stay until one of their numbers or colours changes.
    private func _paint_strokes(_ scene: WallScene, buffer: any MTLCommandBuffer) {
        let paint_key = scene.paint_key
        if paint_key == self.paint_key { return }
        self.paint_key = paint_key
        paint.draw(scene, buffer: buffer)
    }
}
