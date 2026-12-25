import CoreGraphics
import Foundation
import ImageIO
import Metal
import SwiftUI
import UniformTypeIdentifiers

@testable import luminance

/// Paints a picture without a screen.

enum PictureError: Error {
    case NO_TEXTURE, NO_IMAGE
}

@MainActor
func paint_wall(_ scene: WallScene, width: Int, height: Int, ratio: Int = 1, time_s: Double = 3) throws -> CGImage {
    let renderer = try Renderer()
    let layout = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: SCREEN_FORMAT, width: width * ratio, height: height * ratio, mipmapped: false)
    layout.usage = .renderTarget
    layout.storageMode = .shared
    guard let screen = renderer.device.makeTexture(descriptor: layout), let buffer = renderer.make_buffer() else { throw PictureError.NO_TEXTURE }
    let picture = Picture(scene: scene, time_s: time_s, frame_s: 1.0 / 60)
    try renderer.draw(picture, size: SIMD2(Float(width), Float(height)), on: screen, buffer: buffer)
    buffer.commit()
    buffer.waitUntilCompleted()
    if let error = buffer.error { throw error }
    return try _read_image(screen)
}

private func _read_image(_ texture: any MTLTexture) throws -> CGImage {
    let row_bytes = texture.width * 4
    var bytes = [UInt8](repeating: 0, count: row_bytes * texture.height)
    texture.getBytes(&bytes, bytesPerRow: row_bytes, from: MTLRegionMake2D(0, 0, texture.width, texture.height), mipmapLevel: 0)
    let info = CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.noneSkipFirst.rawValue
    guard
        let provider = CGDataProvider(data: Data(bytes) as CFData),
        let space = CGColorSpace(name: CGColorSpace.sRGB),
        let image = CGImage(
            width: texture.width, height: texture.height, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: row_bytes, space: space,
            bitmapInfo: CGBitmapInfo(rawValue: info), provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    else { throw PictureError.NO_IMAGE }
    return image
}

/// Keeps a picture in the folder of `PICTURE_DIR`, so a person can look at it.
func keep_picture(_ image: CGImage, name: String) {
    guard let folder = ProcessInfo.processInfo.environment["PICTURE_DIR"] else { return }
    let url = URL(filePath: folder).appending(path: "\(name).png")
    guard let target = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { return }
    CGImageDestinationAddImage(target, image, nil)
    CGImageDestinationFinalize(target)
}
