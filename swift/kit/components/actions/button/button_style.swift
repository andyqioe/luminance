import SwiftUI

public enum ButtonKind {
    case GLASS
    /// The primary action. Use one in a view.
    case FILLED
}

extension ButtonStyle where Self == LuminanceButtonStyle {
    /// A button of glass.
    public static var luminance: LuminanceButtonStyle { LuminanceButtonStyle(kind: .GLASS) }

    /// A button of glass, or the primary button of a view.
    ///
    /// ```swift
    /// Button("New note") { add_note() }
    ///     .buttonStyle(.luminance(.FILLED))
    /// ```
    ///
    /// - Parameters:
    ///   - is_round: Makes a circle, for a button with only an icon.
    ///   - is_loading: Shows a spinner. The button ignores presses.
    public static func luminance(_ kind: ButtonKind, is_round: Bool = false, is_loading: Bool = false) -> LuminanceButtonStyle {
        LuminanceButtonStyle(kind: kind, is_round: is_round, is_loading: is_loading)
    }
}

/// The look of a button. The role `.destructive` gives it the colour of an action that deletes, and `controlSize` gives it its height.
public struct LuminanceButtonStyle: ButtonStyle {
    let kind: ButtonKind
    var is_round = false
    var is_loading = false

    public func makeBody(configuration: Configuration) -> some View {
        ButtonFace(configuration: configuration, style: self)
    }
}

private struct ButtonFace: View {
    let configuration: ButtonStyleConfiguration
    let style: LuminanceButtonStyle
    @Environment(\.design) private var design
    @Environment(\.isEnabled) private var is_enabled
    @Environment(\.buttonSizing) private var sizing

    var body: some View {
        let fill = _find_fill()
        HStack(spacing: design[.SPACE_2]) {
            if style.is_loading { Spinner(is_white: fill.is_solid) }
            configuration.label
        }
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .frame(maxWidth: sizing == .flexible ? .infinity : nil)
        .foregroundStyle(fill.is_solid ? AnyShapeStyle(.white) : AnyShapeStyle(.token(.LG_FOREGROUND)))
        .modifier(FieldFace(fill: fill, is_round: style.is_round, is_interactive: true))
        .opacity(is_enabled ? 1 : 0.35)
        .allowsHitTesting(!style.is_loading)
    }

    private func _find_fill() -> FieldFill {
        if configuration.role == .destructive { return .DESTRUCTIVE }
        if style.kind == .FILLED { return .PRIMARY }
        return configuration.isPressed ? .PRESSED : .FIELD
    }
}

private struct Spinner: View {
    let is_white: Bool
    @Environment(\.colorScheme) private var theme

    var body: some View {
        // The spinner of a Mac takes no tint. In the dark theme it is white.
        ProgressView()
            .controlSize(.small)
            .tint(is_white ? AnyShapeStyle(.white) : AnyShapeStyle(.tint))
            .environment(\.colorScheme, is_white ? .dark : theme)
    }
}
