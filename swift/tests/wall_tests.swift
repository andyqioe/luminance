import SwiftUI
import Testing

@testable import luminance

@MainActor
@Suite struct WallTests {
    @Test("Paints the wall", arguments: [ColorScheme.light, .dark])
    func paints_wall(theme: ColorScheme) throws {
        let image = try paint_wall(WallScene(design: .SUNSET, theme: theme), width: 1440, height: 900)
        keep_picture(image, name: theme == .dark ? "wall_dark" : "wall_light")
        #expect(image.width == 1440)
    }
}
