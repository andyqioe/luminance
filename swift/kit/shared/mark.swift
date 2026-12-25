import SwiftUI

/// The small box or circle of a checkbox or a radio button.
struct Mark<Sign: View>: View {
    let corner: Double
    let is_on: Bool
    @ViewBuilder let sign: Sign
    @Environment(\.design) private var design

    var body: some View {
        RoundedRectangle(cornerRadius: corner)
            .fill(.token(is_on ? .LG_FILL : .LG_RAIL))
            .strokeBorder(.token(is_on ? .LG_FILL : .LG_FIELD_OUTLINE), lineWidth: 0.5)
            .overlay { if is_on { sign.foregroundStyle(.white) } }
            .frame(width: _SIDE, height: _SIDE)
            .animation(.easeOut(duration: 0.12), value: is_on)
    }
}

private let _SIDE = 20.0

/// A row with a mark and its text. A press makes the mark smaller, and all of the row takes it.
struct MarkRowStyle: ButtonStyle {
    @Environment(\.isEnabled) private var is_enabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .padding(.vertical, 6)
            .contentShape(.rect)
            .opacity(is_enabled ? 1 : 0.4)
            .environment(\.is_mark_pressed, configuration.isPressed)
    }
}

extension EnvironmentValues {
    @Entry var is_mark_pressed = false
}

struct MarkRow<Sign: View, Label: View>: View {
    let corner: Double
    let is_on: Bool
    @ViewBuilder let sign: Sign
    @ViewBuilder let label: Label
    @Environment(\.design) private var design
    @Environment(\.is_mark_pressed) private var is_pressed

    var body: some View {
        HStack(spacing: design[.SPACE_2]) {
            Mark(corner: corner, is_on: is_on) { sign }
                .scaleEffect(is_pressed ? 0.92 : 1)
            label
        }
        .set_type(.CONTROL_LARGE)
        .foregroundStyle(.token(.LG_FOREGROUND))
    }
}
