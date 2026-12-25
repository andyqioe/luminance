import SwiftUI

/// The light that splits at the edge of the glass. All of its colours and sizes are tokens.
struct SplitLight: View {
    let corner: Double
    /// Glass with a fill is almost opaque, so less light comes through its edge.
    var has_fill = false
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme

    var body: some View {
        RoundedRectangle(cornerRadius: corner)
            .fill(.white)
            .colorEffect(_shader)
            .opacity(has_fill ? design[.EDGE_FILLED] : design[EDGE_STRENGTH.pick(theme)])
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    private var _shader: Shader {
        SHADERS.split_light(.boundingRect, .float(corner), .float(design[.EDGE_WIDTH]), .colorArray(_colors))
    }

    private var _colors: [Color] {
        let sun = design[.LIGHT_SUN][theme].color.opacity(design[.EDGE_SUN] / 100)
        return [sun] + _PALE_COLORS.map { design[$0][theme].color }
    }
}

let SHADERS = ShaderLibrary.bundle(.module)
let EDGE_STRENGTH = ThemeNumber(day: .EDGE_STRENGTH_DAY, dusk: .EDGE_STRENGTH_DUSK)
private let _PALE_COLORS: [ColorToken] = [.LIGHT_PEACH, .LIGHT_ROSE, .LIGHT_LILAC, .LIGHT_SKY, .LIGHT_AQUA, .LIGHT_BUTTER]
