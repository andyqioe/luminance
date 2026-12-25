import SwiftUI

/// Selects one option from a list of the system. Use it for 5 or more options, or when space is small.
///
/// ```swift
/// Select("Appearance", selection: $appearance, choices: [
///     Choice(.AUTO, "Automatic"), Choice(.LIGHT, "Light"), Choice(.DARK, "Dark"),
/// ])
/// ```
public struct Select<Value: Hashable>: View {
    private let label: String
    @Binding private var selection: Value
    private let choices: [Choice<Value>]
    @Environment(\.design) private var design

    /// - Parameter label: Tells a person who does not see the control what it is for.
    public init(_ label: String, selection: Binding<Value>, choices: [Choice<Value>]) {
        self.label = label
        _selection = selection
        self.choices = choices
    }

    public var body: some View {
        Menu {
            Picker(label, selection: $selection) {
                ForEach(choices) { Text($0.label).tag($0.value).disabled(!$0.is_enabled) }
            }
            .pickerStyle(.inline)
            .labelsHidden()
        } label: {
            HStack(spacing: design[.SPACE_2]) {
                Text(_shown_label)
                Image(systemName: "chevron.up.chevron.down")
                    .imageScale(.small)
                    .foregroundStyle(.token(.LG_MUTED))
            }
        }
        .menuStyle(.button)
        .buttonStyle(.luminance)
        .accessibilityLabel(label)
        .accessibilityValue(_shown_label)
    }

    private var _shown_label: String {
        choices.first { $0.value == selection }?.label ?? ""
    }
}
