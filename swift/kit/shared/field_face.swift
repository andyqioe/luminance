import SwiftUI

/// The capsule of a button, a field or a select: its height, its type and its glass.
struct FieldFace: ViewModifier {
    var fill = FieldFill.FIELD
    var is_round = false
    var is_interactive = false
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme
    @Environment(\.controlSize) private var control_size
    @Environment(\.is_on_glass) private var is_on_glass
    @Environment(\.is_in_drop) private var is_in_drop

    func body(content: Content) -> some View {
        let measure = ControlMeasure(control_size)
        let height = design[measure.height]
        let face = content
            .set_type(measure.type)
            .padding(.horizontal, is_round ? 0 : measure.padding)
            .frame(minWidth: height, minHeight: height)
            .contentShape(.capsule)
        if is_in_drop {
            face.preference(key: DropTint.self, value: fill.pick(is_on_glass: false))
        } else {
            face.modifier(GlassFace(fill: _color, corner: _ROUND, has_fill: fill.is_solid, is_interactive: is_interactive))
        }
    }

    private var _color: Color {
        design[fill.pick(is_on_glass: is_on_glass)][theme].color
    }
}

/// More than half of the height of each control, so both ends are round.
private let _ROUND = 100.0

enum FieldFill {
    case FIELD, PRESSED, PRIMARY, DESTRUCTIVE

    var is_solid: Bool { self == .PRIMARY || self == .DESTRUCTIVE }

    func pick(is_on_glass: Bool) -> ColorToken {
        switch self {
        case .FIELD: is_on_glass ? .LG_WITHIN : .LG_FIELD_GLASS
        case .PRESSED: is_on_glass ? .LG_WITHIN_ACTIVE : .LG_FIELD_GLASS_ACTIVE
        case .PRIMARY: .BUTTON_FILL
        case .DESTRUCTIVE: .LG_DESTRUCTIVE
        }
    }
}

extension EnvironmentValues {
    /// A control in a `Fluid` has no glass of its own, because the water is its glass.
    @Entry var is_in_drop = false
}

/// Tells a `Fluid` the colour of the control on a drop.
struct DropTint: PreferenceKey {
    static let defaultValue = ColorToken.LG_FIELD_GLASS

    static func reduce(value: inout ColorToken, nextValue: () -> ColorToken) {
        value = nextValue()
    }
}
