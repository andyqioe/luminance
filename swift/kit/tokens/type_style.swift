import SwiftUI

/// The size and the weight of text.
public struct TypeStyle: Hashable, Sendable {
    public var size: Double
    public var line_height: Double
    /// From 100 to 900, as in a stylesheet.
    public var weight: Double
    public var is_mono: Bool

    public init(size: Double = 15, line_height: Double = 21, weight: Double = 400, is_mono: Bool = false) {
        self.size = size
        self.line_height = line_height
        self.weight = weight
        self.is_mono = is_mono
    }

    func make_font(growth: Double) -> Font {
        .system(size: size * growth, weight: _find_weight(), design: is_mono ? .monospaced : .default)
    }

    private func _find_weight() -> Font.Weight {
        let step = min(max(Int((weight / 100).rounded()), 1), _WEIGHTS.count)
        return _WEIGHTS[step - 1]
    }
}

private let _WEIGHTS: [Font.Weight] = [.ultraLight, .thin, .light, .regular, .medium, .semibold, .bold, .heavy, .black]

extension View {
    /// Gives text a style of the design system. The text grows with the size that a person selects in the system.
    public func set_type(_ token: TypeToken) -> some View {
        modifier(TypeModifier(token: token))
    }
}

private struct TypeModifier: ViewModifier {
    let token: TypeToken
    @Environment(\.design) private var design
    @ScaledMetric(relativeTo: .body) private var growth = 1.0

    func body(content: Content) -> some View {
        let style = design[token]
        content
            .font(style.make_font(growth: growth))
            .lineHeight(.multiple(factor: style.line_height / style.size))
    }
}
