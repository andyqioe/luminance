import SwiftUI

/// Finds one option in a long list while a person types. The arrow at the end of the field opens the full list.
///
/// ```swift
/// Combobox("City", selection: $city, choices: cities.map { Choice($0, $0.name) })
/// ```
public struct Combobox<Value: Hashable>: View {
    private let label: String
    @Binding private var selection: Value?
    private let choices: [Choice<Value>]
    private let empty: String
    @State private var text = ""
    @State private var is_open = false
    /// The option that the return key selects.
    @State private var active: Value?
    /// The option that the list must show. The pointer does not change it, so the list does not move below the pointer.
    @State private var target: Value?
    @FocusState private var has_focus: Bool
    @Environment(\.design) private var design
    @Environment(\.controlSize) private var control_size

    /// - Parameters:
    ///   - label: Shows in the empty field, and tells a person who does not see the field what it is for.
    ///   - empty: Tells the person what to do when no option has the text.
    public init(_ label: String, selection: Binding<Value?>, choices: [Choice<Value>], empty: String = "No results") {
        self.label = label
        _selection = selection
        self.choices = choices
        self.empty = empty
    }

    public var body: some View {
        Input(label, text: $text, is_clearable: true) { _opener }
            .autocorrectionDisabled()
            .focused($has_focus)
            .onChange(of: text) { _follow_text() }
            .onChange(of: selection, initial: true) { text = _selected_label }
            .onChange(of: has_focus) { if !has_focus { _leave() } }
            .onSubmit { if is_open { _select(active) } }
            .onKeyPress(.downArrow) { _move(by: 1) }
            .onKeyPress(.upArrow) { _move(by: -1) }
            .onKeyPress(.escape) { _close() }
            .overlay(alignment: .top) { if is_open { _list } }
            .zIndex(is_open ? 1 : 0)
            .animation(.snappy(duration: 0.2), value: is_open)
    }

    private var _selected_label: String {
        choices.first { $0.value == selection }?.label ?? ""
    }

    /// The text of the selected option is not a search.
    private var _is_search: Bool { !text.isEmpty && text != _selected_label }

    private var _found: [Choice<Value>] {
        choices.filter { $0.is_enabled && (!_is_search || $0.label.localizedStandardContains(text)) }
    }

    private var _opener: some View {
        FieldButton(label: "Show all options", icon: "chevron.down", press: _toggle)
            .rotationEffect(.degrees(is_open ? 180 : 0))
    }

    private var _list: some View {
        ScrollViewReader { reader in
            ScrollView {
                VStack(spacing: 0) {
                    ForEach(_found, content: _make_row)
                    if _found.isEmpty { _empty_row }
                }
                .padding(_LIST_PADDING)
            }
            .onChange(of: target, initial: true) { target.map { reader.scrollTo($0) } }
        }
        .frame(maxHeight: 264)
        .fixedSize(horizontal: false, vertical: true)
        .add_glass(corner: _LIST_CORNER)
        .background { GeometryReader { box in TouchField { _watch($0, size: box.size) } } }
        .offset(y: _list_top)
        .transition(.scale(scale: 0.96, anchor: .top).combined(with: .opacity))
    }

    /// How far the list is below the top of the field.
    private var _list_top: Double { design[ControlMeasure(control_size).height] + design[.SPACE_2] }

    private var _empty_row: some View {
        Text(empty)
            .foregroundStyle(.token(.LG_MUTED))
            .frame(maxWidth: .infinity)
            .padding(design[.SPACE_3])
    }

    private func _make_row(_ choice: Choice<Value>) -> some View {
        Button {
            _select(choice.value)
        } label: {
            HStack {
                Text(choice.label)
                Spacer()
                if choice.value == selection { Image(systemName: "checkmark") }
            }
            .set_type(.CONTROL_LARGE)
            .padding(.horizontal, design[.SPACE_3])
            .frame(minHeight: 36)
            .background(.token(.LG_HIGHLIGHT).opacity(choice.value == active ? 1 : 0), in: .rect(cornerRadius: _LIST_CORNER - _LIST_PADDING))
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .onHover { if $0 { active = choice.value } }
    }

    private func _follow_text() {
        is_open = _is_search
        active = _found.first?.value
        if text.isEmpty { selection = nil }
    }

    /// A press outside the field and its list ends the search.
    private func _watch(_ event: TouchEvent, size: CGSize) {
        guard case .PRESS(let place) = event else { return }
        let box = CGRect(x: 0, y: -_list_top, width: size.width, height: size.height + _list_top)
        if box.contains(place) { return }
        has_focus = false
        _leave()
    }

    /// A search that the person did not finish goes away.
    private func _leave() {
        is_open = false
        text = _selected_label
    }

    private func _open(at value: Value?) {
        active = value ?? _found.first?.value
        target = active
        is_open = true
    }

    private func _toggle() {
        if is_open { is_open = false } else { _open(at: selection) }
    }

    private func _close() -> KeyPress.Result {
        guard is_open else { return .ignored }
        is_open = false
        return .handled
    }

    /// The arrow keys open the list, and then go through it in a circle.
    private func _move(by step: Int) -> KeyPress.Result {
        let found = _found
        let place = found.firstIndex { $0.value == active }
        let next = place.map { found[($0 + step + found.count) % found.count].value }
        _open(at: is_open ? next : selection)
        return .handled
    }

    private func _select(_ value: Value?) {
        guard let choice = choices.first(where: { $0.value == value }) else { return }
        selection = choice.value
        text = choice.label
        is_open = false
    }
}

private let _LIST_CORNER = 20.0
private let _LIST_PADDING = 6.0
