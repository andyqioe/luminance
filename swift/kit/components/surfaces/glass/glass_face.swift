import SwiftUI

/// Glass with a tint, in one shape. Each part of the kit that is glass uses it.
struct GlassFace: ViewModifier {
    let fill: Color
    let corner: Double
    /// Glass with a strong fill has less light at its edge.
    var has_fill = false
    var has_edge = true
    var is_interactive = false
    @Environment(\.is_on_glass) private var is_on_glass
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceTransparency) private var has_less_glass
    @Environment(\.design) private var design

    func body(content: Content) -> some View {
        content
            .background(_shown_fill, in: _shape)
            .background(_shade, in: _shape)
            .glassEffect(_glass, in: _shape)
            .overlay { if has_edge { SplitLight(corner: corner, has_fill: has_fill) } }
    }

    private var _shape: RoundedRectangle { RoundedRectangle(cornerRadius: corner) }

    /// Glass on glass has nothing to bend, so there only the fill shows.
    private var _glass: Glass {
        is_on_glass ? .identity : .clear.interactive(is_interactive)
    }

    /// A pane without glass must be solid, because text is on it.
    private var _shown_fill: Color {
        let must_be_solid = has_less_glass && !has_fill && !is_on_glass
        return must_be_solid ? design[.LG_SURFACE][theme].color : fill
    }

    /// The clear glass of the system adds some light in the dark theme. The shade takes it away.
    private var _shade: Color {
        theme == .dark && !is_on_glass ? .black.opacity(GLASS_SHADE) : .clear
    }
}

let GLASS_SHADE = 0.22

extension EnvironmentValues {
    /// A control on a pane of glass is a layer on it, because glass on glass has nothing to bend.
    @Entry var is_on_glass = false
}
