import SwiftUI

/// The size, the weight and the space of text.
public struct TypeStyle: Hashable, Sendable {
    public var size: Double
    public var line_height: Double
    /// From 100 to 900, as in a stylesheet.
    public var weight: Double
    /// The space between the letters, as a part of the size.
    public var tracking: Double
    public var is_mono: Bool

    public init(size: Double = 16, line_height: Double = 24, weight: Double = 400, tracking: Double = 0, is_mono: Bool = false) {
        self.size = size
        self.line_height = line_height
        self.weight = weight
        self.tracking = tracking
        self.is_mono = is_mono
    }

    /// The system rounds a weight to a named one. The weight axis of the font takes each number, as in a browser.
    func make_font(size: Double) -> CTFont {
        let regular = is_mono ? SystemFont.monospacedSystemFont(ofSize: size, weight: .regular) : .systemFont(ofSize: size)
        let axes = [kCTFontVariationAttribute: [_WEIGHT_AXIS: weight]] as CFDictionary
        return CTFontCreateCopyWithAttributes(regular, size, nil, CTFontDescriptorCreateWithAttributes(axes))
    }
}

#if os(macOS)
private typealias SystemFont = NSFont
#else
private typealias SystemFont = UIFont
#endif

/// The four letters "wght", as the number that a font uses for this axis.
private let _WEIGHT_AXIS = 0x7767_6874

extension View {
    /// Gives text a style of the design system. The text grows with the size that a person selects in the system.
    public func set_type(_ token: TypeToken) -> some View {
        modifier(TypeModifier(token: token))
    }
}

private struct TypeModifier: ViewModifier {
    let token: TypeToken
    @Environment(\.design) private var design
    @Environment(\.legibilityWeight) private var legibility_weight
    @ScaledMetric(relativeTo: .body) private var text_growth = 1.0
    /// A title is large already, so it grows less than small text.
    @ScaledMetric(relativeTo: .largeTitle) private var title_growth = 1.0

    private var style: TypeStyle {
        var style = design[token]
        style.weight += legibility_weight == .bold ? _BOLD_STEP : 0
        return style
    }

    func body(content: Content) -> some View {
        let size = style.size * (style.size < _TITLE_SIZE ? text_growth : title_growth)
        content
            .font(Font(style.make_font(size: size)))
            .tracking(style.tracking * size)
            .lineHeight(.multiple(factor: style.line_height / style.size))
    }
}

/// Text of this size or more is a title.
private let _TITLE_SIZE = 20.0

/// The system has a setting for bold text. The weight axis does not follow it, so each weight gets this much more.
private let _BOLD_STEP = 200.0
