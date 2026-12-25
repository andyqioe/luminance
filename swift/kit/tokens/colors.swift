import SwiftUI

/// A colour as numbers. It can go to a view, to a shader and to a stylesheet.
public struct Rgba: Hashable, Sendable {
    /// From 0 to 255.
    public var red: Double
    public var green: Double
    public var blue: Double
    /// From 0 to 1.
    public var alpha: Double

    public init(_ red: Double, _ green: Double, _ blue: Double, _ alpha: Double = 1) {
        self.red = red
        self.green = green
        self.blue = blue
        self.alpha = alpha
    }

    public init(_ color: Color.Resolved) {
        self.init(Double(color.red) * 255, Double(color.green) * 255, Double(color.blue) * 255, Double(color.opacity))
    }

    public var color: Color {
        Color(.sRGB, red: red / 255, green: green / 255, blue: blue / 255, opacity: alpha)
    }
}

/// A colour with one value for each theme.
public struct ThemeColor: Hashable, Sendable {
    public var light: Rgba
    public var dark: Rgba

    public init(light: Rgba, dark: Rgba) {
        self.light = light
        self.dark = dark
    }

    /// Makes a colour that is the same in both themes.
    public init(_ color: Rgba) {
        self.init(light: color, dark: color)
    }

    public subscript(theme: ColorScheme) -> Rgba {
        get { theme == .dark ? dark : light }
        set {
            if theme == .dark { dark = newValue } else { light = newValue }
        }
    }
}

/// A colour of the design system. It follows the theme and the design of its view.
///
/// ```swift
/// Text("12 photos").foregroundStyle(.token(.LG_MUTED))
/// ```
public struct TokenStyle: ShapeStyle {
    private let token: ColorToken

    public init(_ token: ColorToken) {
        self.token = token
    }

    public func resolve(in environment: EnvironmentValues) -> Color {
        let color = environment.design[token][environment.colorScheme].color
        // The system fills a selected row with a strong colour, and text on it is white.
        let is_on_selection = environment.backgroundProminence == .increased
        return is_on_selection && _TEXT_COLORS.contains(token) ? .white : color
    }
}

private let _TEXT_COLORS: Set<ColorToken> = [.LG_FOREGROUND, .LG_MUTED]

extension ShapeStyle where Self == TokenStyle {
    public static func token(_ token: ColorToken) -> TokenStyle {
        TokenStyle(token)
    }
}
