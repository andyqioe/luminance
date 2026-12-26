import SwiftUI

public enum GlassKind {
    /// Goes below text, such as a card or a caption.
    case REGULAR
    /// Goes on pictures and video, with a short, large text.
    case CLEAR
}

extension View {
    /// Puts these views on a pane of glass.
    ///
    /// ```swift
    /// Text("12 photos")
    ///     .padding(20)
    ///     .add_glass()
    /// ```
    ///
    /// The system makes the glass: it blurs and bends what is behind it. The design gives the tint, and the split light at the edge.
    ///
    /// - Parameters:
    ///   - corner: The corner in pt. Without it, the glass has the corner of a card. A large number makes both ends round.
    ///   - is_interactive: The glass answers a touch. Use it only when a person can press the pane.
    public func add_glass(_ kind: GlassKind = .REGULAR, corner: Double? = nil, is_interactive: Bool = false) -> some View {
        modifier(GlassPane(kind: kind, corner: corner, is_interactive: is_interactive))
    }
}

private struct GlassPane: ViewModifier {
    let kind: GlassKind
    let corner: Double?
    let is_interactive: Bool
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme

    func body(content: Content) -> some View {
        let tint: ColorToken = kind == .CLEAR ? .LG_GLASS_CLEAR : .LG_GLASS
        content
            .environment(\.is_on_glass, true)
            .modifier(GlassFace(fill: design[tint][theme].color, corner: corner ?? design[.RADIUS_CARD], is_interactive: is_interactive))
    }
}
