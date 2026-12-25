import SwiftUI

/// Selects one option from a short list, with all options in view.
///
/// ```swift
/// RadioGroup("Pages", selection: $pages, choices: [
///     Choice(.ALL, "All 12 pages"),
///     Choice(.CURRENT, "This page"),
/// ])
/// ```
public struct RadioGroup<Value: Hashable>: View {
    private let label: String
    @Binding private var selection: Value
    private let choices: [Choice<Value>]
    @Environment(\.design) private var design

    /// - Parameter label: Tells a person who does not see the group what it is for.
    public init(_ label: String, selection: Binding<Value>, choices: [Choice<Value>]) {
        self.label = label
        _selection = selection
        self.choices = choices
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(choices, content: _make_row)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private func _make_row(_ choice: Choice<Value>) -> some View {
        let is_on = choice.value == selection
        return Button {
            selection = choice.value
        } label: {
            MarkRow(corner: 10, is_on: is_on) {
                Circle().frame(width: 7, height: 7)
            } label: {
                Text(choice.label)
            }
        }
        .buttonStyle(MarkRowStyle())
        .disabled(!choice.is_enabled)
        .accessibilityAddTraits(is_on ? .isSelected : [])
    }
}
