import SwiftUI
import luminance

/// One row of the studio, and the token that it changes.
enum StudioControl: Identifiable {
    /// A number that differs between the themes has a token for each one.
    case NUMBER(String, NumberToken, dusk: NumberToken? = nil, ClosedRange<Double>, step: Double)
    case COLOR(String, ColorToken)
    case TYPE(String, TypeToken)

    var id: String {
        switch self {
        case .NUMBER(_, let token, _, _, _): token.rawValue
        case .COLOR(_, let token): token.rawValue
        case .TYPE(_, let token): token.rawValue
        }
    }
}

struct StudioGroup: Identifiable {
    let name: String
    let about: String
    let controls: [StudioControl]

    var id: String { name }
}

struct StudioPart: Identifiable {
    let name: String
    let groups: [StudioGroup]

    var id: String { name }
}

struct StudioRow: View {
    let control: StudioControl
    @Environment(\.colorScheme) private var theme
    @Environment(Workshop.self) private var workshop

    var body: some View {
        switch control {
        case .NUMBER(let label, let day, let dusk, let range, let step):
            NumberRow(label: label, value: _bind(theme == .dark ? dusk ?? day : day), range: range, step: step)
        case .COLOR(let label, let token):
            ColorRow(label: label, value: _bind(token))
        case .TYPE(let label, let token):
            TypeRows(label: label, token: token, style: _bind(token))
        }
    }

    private func _bind(_ token: NumberToken) -> Binding<Double> {
        Binding { workshop.design[token] } set: { workshop.design[token] = $0 }
    }

    private func _bind(_ token: ColorToken) -> Binding<Rgba> {
        Binding { workshop.design[token][theme] } set: { workshop.design[token][theme] = $0 }
    }

    private func _bind(_ token: TypeToken) -> Binding<TypeStyle> {
        Binding { workshop.design[token] } set: { workshop.design[token] = $0 }
    }
}

/// The number that a person moves now. The page shows only this one, so the person can see the wall.
@MainActor
@Observable
final class Moving {
    private(set) var label: String?
    private(set) var text = ""
    @ObservationIgnored private var closing: Task<Void, Never>?

    /// The page comes back a short time after the last change. In iOS 26, a slider does not always tell when a person lets it go.
    func show(_ label: String, _ text: String) {
        self.label = label
        self.text = text
        closing?.cancel()
        closing = Task {
            try? await Task.sleep(for: .seconds(1.2))
            if !Task.isCancelled { self.label = nil }
        }
    }
}

private struct NumberRow: View {
    let label: String
    @Binding var value: Double
    let range: ClosedRange<Double>
    let step: Double
    @Environment(Moving.self) private var moving

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text(label)
                Spacer()
                Text(_text).foregroundStyle(.token(.LG_MUTED)).monospacedDigit()
            }
            .set_type(.CONTROL)
            Slider(value: _rounded, in: range) { Text(label) }.labelsHidden()
        }
    }

    /// A slider with steps shows a mark for each one, and a number has hundreds of steps.
    private var _rounded: Binding<Double> {
        Binding { value } set: { place in
            value = min(max((place / step).rounded() * step, range.lowerBound), range.upperBound)
            moving.show(label, _text)
        }
    }

    private var _text: String {
        let digits = max(0, Int((-log10(step)).rounded(.up)))
        return value.formatted(.number.precision(.fractionLength(digits)))
    }
}

private struct ColorRow: View {
    let label: String
    @Binding var value: Rgba
    @Environment(\.self) private var environment

    var body: some View {
        ColorPicker(label, selection: Binding { value.color } set: { value = Rgba($0.resolve(in: environment)) })
            .set_type(.CONTROL)
    }
}

private struct TypeRows: View {
    let label: String
    let token: TypeToken
    @Binding var style: TypeStyle

    var body: some View {
        VStack(alignment: .leading) {
            Text(label).set_type(token)
            NumberRow(label: "Size", value: $style.size, range: 8...120, step: 0.5)
            NumberRow(label: "Height of a line", value: $style.line_height, range: 8...140, step: 0.5)
            NumberRow(label: "Weight", value: $style.weight, range: 100...900, step: 10)
            NumberRow(label: "Letter space", value: $style.tracking, range: -0.1...0.3, step: 0.001)
        }
    }
}
