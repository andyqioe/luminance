import Foundation
import SwiftUI

/// Reads and writes a design as a stylesheet. The studio of the web version gives the same file, so one design works in both versions.
extension Design {
    /// Returns this design with the values of a stylesheet.
    ///
    /// ```swift
    /// let styles = try String(contentsOf: Bundle.main.url(forResource: "look", withExtension: "css")!, encoding: .utf8)
    /// NotesView().use_luminance(.SUNSET.apply_styles(styles))
    /// ```
    ///
    /// Some tokens have an effect only in the web version, because the system makes the glass here. They change nothing.
    public func apply_styles(_ styles: String) -> Design {
        var design = self
        for rule in styles.replacing(_COMMENT, with: "").matches(of: _RULE) {
            let place = CssPlace(selector: String(rule.output.1))
            for line in rule.output.2.matches(of: _LINE) {
                design._set(String(line.output.1), to: String(line.output.2), in: place)
            }
        }
        return design
    }

    /// The values that differ from the usual look, as a stylesheet.
    public func write_styles() -> String {
        let numbers = NumberToken.allCases.filter { self[$0] != Design.SUNSET[$0] }.map { "--\($0.rawValue): \(_print(self[$0]))\($0.unit);" }
        let types = TypeToken.allCases.filter { self[$0] != Design.SUNSET[$0] }.map { "--type-\($0.rawValue): \(self[$0].css);" }
        let dark = _list_colors(.dark)
        return [
            _write_rule(":root,\n[data-theme]", numbers + types),
            _write_rule(":root,\n[data-theme=\"light\"]", _list_colors(.light)),
            _write_rule("[data-theme=\"dark\"]", dark),
            dark.isEmpty ? "" : "@media (prefers-color-scheme: dark) {\n\(_write_rule(":root:not([data-theme=\"light\"])", dark))}\n",
        ]
        .filter { !$0.isEmpty }
        .joined(separator: "\n")
    }

    private func _list_colors(_ theme: ColorScheme) -> [String] {
        ColorToken.allCases.filter { self[$0][theme] != Design.SUNSET[$0][theme] }.map { "--\($0.rawValue): \(self[$0][theme].css);" }
    }

    private mutating func _set(_ name: String, to text: String, in place: CssPlace) {
        if let token = NumberToken(rawValue: name), let number = _read_numbers(text).first { self[token] = number }
        if let token = TypeToken(rawValue: name.replacing(/^type-/, with: "")), let style = TypeStyle(css: text, is_mono: self[token].is_mono) { self[token] = style }
        guard let token = ColorToken(rawValue: name) else { return }
        for theme in place.themes {
            guard let color = _find_color(text, in: theme) else { continue }
            self[token][theme] = color
        }
    }

    /// A token can have the value of another token.
    private func _find_color(_ text: String, in theme: ColorScheme) -> Rgba? {
        guard let alias = text.firstMatch(of: _ALIAS) else { return Rgba(css: text) }
        return ColorToken(rawValue: String(alias.output.1)).map { self[$0][theme] }
    }
}

/// The part of a stylesheet that a rule is for.
private enum CssPlace {
    case ALL, LIGHT, DARK

    /// The system can also select the dark theme. The rule for that is for all pages without the light theme.
    init(selector: String) {
        let is_dark = selector.contains("\"dark\"") || selector.contains(":not(")
        let is_light = selector.contains("\"light\"")
        self = is_dark ? .DARK : (is_light ? .LIGHT : .ALL)
    }

    var themes: [ColorScheme] {
        switch self {
        case .ALL: [.light, .dark]
        case .LIGHT: [.light]
        case .DARK: [.dark]
        }
    }
}

nonisolated(unsafe) private let _COMMENT = /(?s)\/\*.*?\*\//
nonisolated(unsafe) private let _RULE = /([^{}]+)\{([^{}]*)\}/
nonisolated(unsafe) private let _LINE = /--([\w\-]+)\s*:\s*([^;]+);/
nonisolated(unsafe) private let _ALIAS = /var\(--([\w\-]+)\)/
nonisolated(unsafe) private let _NUMBER = /-?[\d.]+/
nonisolated(unsafe) private let _HEX = /^\s*#([\da-fA-F]{6})\s*$/

private func _read_numbers(_ text: String) -> [Double] {
    text.matches(of: _NUMBER).compactMap { Double($0.output) }
}

private func _print(_ number: Double) -> String {
    number.formatted(.number.precision(.fractionLength(0...4)).grouping(.never).locale(Locale(identifier: "en_US_POSIX")))
}

private func _write_rule(_ selector: String, _ lines: [String]) -> String {
    lines.isEmpty ? "" : "\(selector) {\n\(lines.map { "  \($0)\n" }.joined())}\n"
}

extension Rgba {
    /// Reads `#dddfe2`, `rgb(254 250 244 / 0.44)` or `hsl(212 100% 78%)`.
    init?(css text: String) {
        if let hex = text.firstMatch(of: _HEX), let bits = Int(hex.output.1, radix: 16) {
            self.init(Double(bits >> 16), Double(bits >> 8 & 255), Double(bits & 255))
            return
        }
        let numbers = _read_numbers(text)
        guard numbers.count >= 3 else { return nil }
        let alpha = numbers.count > 3 ? numbers[3] : 1
        guard text.contains("hsl") else {
            self.init(numbers[0], numbers[1], numbers[2], alpha)
            return
        }
        self.init(hue: numbers[0], saturation: numbers[1] / 100, lightness: numbers[2] / 100, alpha: alpha)
    }

    private init(hue: Double, saturation: Double, lightness: Double, alpha: Double) {
        let reach = saturation * min(lightness, 1 - lightness)
        let channels = [0.0, 8, 4].map { start in
            let turn = (start + hue / 30).truncatingRemainder(dividingBy: 12)
            return ((lightness - reach * max(-1, min(turn - 3, 9 - turn, 1))) * 255).rounded()
        }
        self.init(channels[0], channels[1], channels[2], alpha)
    }

    var css: String {
        let channels = [red, green, blue].map { Int($0.rounded()) }
        guard alpha < 1 else { return "#" + channels.map { String(format: "%02x", $0) }.joined() }
        return "rgb(\(channels.map(String.init).joined(separator: " ")) / \(_print(alpha)))"
    }
}

extension TypeStyle {
    /// Reads `600 17px/22px var(--font-sans)`: the weight, the size and the height of a line.
    init?(css text: String, is_mono: Bool) {
        let numbers = _read_numbers(text)
        guard numbers.count >= 3 else { return nil }
        self.init(size: numbers[1], line_height: numbers[2], weight: numbers[0], is_mono: is_mono)
    }

    var css: String {
        "\(_print(weight)) \(_print(size))px/\(_print(line_height))px var(--font-\(is_mono ? "mono" : "sans"))"
    }
}
