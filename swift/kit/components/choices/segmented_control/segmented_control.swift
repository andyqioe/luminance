import SwiftUI

/// Changes between 2 to 5 views or modes. All segments have the same width.
///
/// ```swift
/// SegmentedControl("Range", selection: $range, choices: [
///     Choice(.DAY, "Day"), Choice(.WEEK, "Week"), Choice(.MONTH, "Month"),
/// ])
/// ```
///
/// While a person pulls the thumb, it becomes a lens of glass.
public struct SegmentedControl<Value: Hashable>: View {
    private let label: String
    @Binding private var selection: Value
    private let choices: [Choice<Value>]
    @State private var width = 1.0
    /// The place of the finger while it pulls the thumb.
    @GestureState private var finger_x: Double?
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme
    @Environment(\.controlSize) private var control_size
    @Environment(\.is_on_glass) private var is_on_glass

    /// - Parameter label: Tells a person who does not see the control what it is for.
    public init(_ label: String, selection: Binding<Value>, choices: [Choice<Value>]) {
        self.label = label
        _selection = selection
        self.choices = choices
    }

    public var body: some View {
        let height = design[ControlMeasure(control_size).height]
        HStack(spacing: 0) {
            ForEach(choices, content: _make_segment)
        }
        .frame(height: height)
        .background(alignment: .leading) { _thumb }
        .modifier(GlassFace(fill: _track, corner: height / 2, has_edge: false))
        .onGeometryChange(for: Double.self) { $0.size.width } action: { width = $0 }
        .contentShape(.capsule)
        .gesture(_pull)
        .animation(.snappy(duration: 0.3), value: selection)
        .animation(.snappy(duration: 0.2), value: _is_held)
        .accessibilityRepresentation { _make_picker() }
    }

    private var _segment_width: Double { width / Double(max(1, choices.count)) }
    private var _place: Int { choices.firstIndex { $0.value == selection } ?? 0 }
    private var _is_held: Bool { finger_x != nil }

    private var _track: Color {
        design[is_on_glass ? .LG_WITHIN : .LG_SEGMENT_TRACK][theme].color
    }

    private func _make_segment(_ choice: Choice<Value>) -> some View {
        Text(choice.label)
            .set_type(.CONTROL)
            .fontWeight(choice.value == selection ? .medium : .regular)
            .lineLimit(1)
            .minimumScaleFactor(0.8)
            .foregroundStyle(.token(.LG_SEGMENT_LABEL))
            .padding(.horizontal, design[.SPACE_2])
            .frame(minWidth: 56, maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(.rect)
            .onTapGesture { _select(choice) }
            .opacity(choice.is_enabled ? 1 : 0.4)
    }

    /// The lens is larger than the thumb. It is below the labels, so they stay clear.
    private var _thumb: some View {
        Capsule()
            .fill(.token(.LG_SEGMENT_THUMB).opacity(_is_held ? 0.25 : 1))
            .glassEffect(_is_held ? .clear.interactive() : .identity, in: .capsule)
            .shadow(color: design[.LG_DROP][theme].color, radius: 3, y: 1)
            .padding(_is_held ? -6 : 2)
            .frame(width: _segment_width)
            .offset(x: finger_x.map(_follow) ?? _segment_width * Double(_place))
    }

    /// The middle of the lens is at the finger, but the lens stays in the control.
    private func _follow(_ x: Double) -> Double {
        _limit(x - _segment_width / 2, least: 0, most: width - _segment_width)
    }

    private var _pull: some Gesture {
        DragGesture(minimumDistance: 4)
            .updating($finger_x) { drag, finger_x, _ in finger_x = drag.location.x }
            .onChanged { drag in _select(choices[_find_place(drag.location.x)]) }
    }

    private func _find_place(_ x: Double) -> Int {
        Int(_limit(x / _segment_width, least: 0, most: Double(choices.count - 1)))
    }

    private func _limit(_ number: Double, least: Double, most: Double) -> Double {
        min(max(number, least), max(least, most))
    }

    private func _select(_ choice: Choice<Value>) {
        if choice.is_enabled { selection = choice.value }
    }

    private func _make_picker() -> some View {
        Picker(label, selection: $selection) {
            ForEach(choices) { Text($0.label).tag($0.value) }
        }
        .pickerStyle(.segmented)
    }
}
