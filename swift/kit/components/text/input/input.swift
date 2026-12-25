import SwiftUI

/// Accepts one line of text.
///
/// ```swift
/// Input("Email", text: $email, icon: "envelope", is_clearable: true)
/// Input("Width", text: $width) { Text("px") }
/// ```
public struct Input<Trailing: View>: View {
    private let label: String
    @Binding private var text: String
    private let icon: String?
    private let is_clearable: Bool
    private let trailing: Trailing
    @FocusState private var has_focus: Bool
    @Environment(\.design) private var design
    @Environment(\.isEnabled) private var is_enabled

    /// - Parameters:
    ///   - label: Shows in the empty field, and tells a person who does not see the field what it is for.
    ///   - icon: The name of a symbol of the system.
    ///   - is_clearable: Shows a button that clears the field.
    ///   - trailing: Goes at the end of the field, such as a unit or a key.
    public init(_ label: String, text: Binding<String>, icon: String? = nil, is_clearable: Bool = false, @ViewBuilder trailing: () -> Trailing) {
        self.label = label
        _text = text
        self.icon = icon
        self.is_clearable = is_clearable
        self.trailing = trailing()
    }

    public var body: some View {
        HStack(spacing: 10) {
            if let icon { Image(systemName: icon).foregroundStyle(.token(.LG_PLACEHOLDER)).accessibilityHidden(true) }
            TextField(label, text: $text, prompt: _prompt)
                .textFieldStyle(.plain)
                .focused($has_focus)
                .foregroundStyle(.token(is_enabled ? .LG_FOREGROUND : .LG_PLACEHOLDER))
            if _can_clear { FieldButton(label: "Clear", icon: "xmark.circle.fill") { text = "" }.foregroundStyle(.token(.LG_INPUT_CLEAR)) }
            trailing
                .set_type(.CONTROL)
                .foregroundStyle(.token(.LG_PLACEHOLDER))
        }
        .modifier(FieldFace())
        .onTapGesture { has_focus = true }
        .overlay { FocusRing(is_shown: has_focus) }
    }

    private var _prompt: Text {
        Text(label).foregroundStyle(.token(.LG_PLACEHOLDER))
    }

    private var _can_clear: Bool { is_clearable && is_enabled && !text.isEmpty }
}

extension Input where Trailing == EmptyView {
    public init(_ label: String, text: Binding<String>, icon: String? = nil, is_clearable: Bool = false) {
        self.init(label, text: text, icon: icon, is_clearable: is_clearable) { EmptyView() }
    }
}

/// Shows which field gets the keys. A phone shows its keyboard, so it needs no ring.
private struct FocusRing: View {
    let is_shown: Bool

    var body: some View {
        #if os(macOS)
        Capsule()
            .stroke(.token(.LG_RING), lineWidth: 2)
            .padding(-3)
            .opacity(is_shown ? 1 : 0)
            .allowsHitTesting(false)
        #endif
    }
}
