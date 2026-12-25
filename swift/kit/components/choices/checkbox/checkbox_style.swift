import SwiftUI

public enum ToggleKind {
    /// Has an effect immediately.
    case SWITCH
    /// Selects one or more options from a list. It can also show that only some of its parts are on.
    case CHECKBOX
}

extension ToggleStyle where Self == LuminanceToggleStyle {
    /// A switch or a checkbox.
    ///
    /// ```swift
    /// Toggle("Show hidden files", isOn: $shows_hidden)
    ///     .toggleStyle(.luminance(.CHECKBOX))
    /// ```
    public static func luminance(_ kind: ToggleKind) -> LuminanceToggleStyle {
        LuminanceToggleStyle(kind: kind)
    }
}

public struct LuminanceToggleStyle: ToggleStyle {
    let kind: ToggleKind

    public func makeBody(configuration: Configuration) -> some View {
        switch kind {
        case .SWITCH: Toggle(configuration).toggleStyle(.switch).tint(TokenStyle(.LG_ON))
        case .CHECKBOX: Checkbox(configuration: configuration)
        }
    }
}

private struct Checkbox: View {
    let configuration: ToggleStyleConfiguration

    var body: some View {
        Button(action: _toggle) {
            MarkRow(corner: 6, is_on: configuration.isOn || configuration.isMixed) {
                Image(systemName: configuration.isMixed ? "minus" : "checkmark")
                    .font(.system(size: 11, weight: .bold))
            } label: {
                configuration.label
            }
        }
        .buttonStyle(MarkRowStyle())
        .accessibilityRepresentation { Toggle(configuration) }
    }

    private func _toggle() {
        configuration.isOn.toggle()
    }
}
