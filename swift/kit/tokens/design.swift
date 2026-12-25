import SwiftUI

/// The values of all tokens. An app has one design, and a view can change a part of it.
public struct Design: Hashable, Sendable {
    public private(set) var numbers: [NumberToken: Double]
    public private(set) var colors: [ColorToken: ThemeColor]
    public private(set) var types: [TypeToken: TypeStyle]

    init(numbers: [NumberToken: Double], colors: [ColorToken: ThemeColor], types: [TypeToken: TypeStyle]) {
        self.numbers = numbers
        self.colors = colors
        self.types = types
    }

    public subscript(token: NumberToken) -> Double {
        get { numbers[token, default: 0] }
        set { numbers[token] = newValue }
    }

    public subscript(token: ColorToken) -> ThemeColor {
        get { colors[token, default: ThemeColor(Rgba(0, 0, 0, 0))] }
        set {
            let old = self[token]
            colors[token] = newValue
            _move_followers(of: token, from: old)
        }
    }

    public subscript(token: TypeToken) -> TypeStyle {
        get { types[token, default: TypeStyle()] }
        set { types[token] = newValue }
    }

    /// Some tokens have the value of another token. They follow it until they get a value of their own.
    private mutating func _move_followers(of token: ColorToken, from old: ThemeColor) {
        for (follower, theme) in token.followers where self[follower][theme] == old[theme] {
            self[follower][theme] = self[token][theme]
        }
    }

    /// Makes a look from this one.
    func change(numbers: [NumberToken: Double], colors: [ColorToken: ThemeColor]) -> Design {
        var design = self
        design.numbers.merge(numbers) { _, new in new }
        design.colors.merge(colors) { _, new in new }
        return design
    }
}

/// A number that differs between the themes has two tokens.
struct ThemeNumber {
    let day: NumberToken
    let dusk: NumberToken

    func pick(_ theme: ColorScheme) -> NumberToken {
        theme == .dark ? dusk : day
    }
}

extension EnvironmentValues {
    /// The values of all tokens for this view.
    @Entry public var design: Design = .SUNSET
}

extension View {
    /// Changes one number for these views.
    public func set_token(_ token: NumberToken, to number: Double) -> some View {
        transformEnvironment(\.design) { $0[token] = number }
    }

    /// Changes one colour for these views.
    public func set_token(_ token: ColorToken, to color: ThemeColor) -> some View {
        transformEnvironment(\.design) { $0[token] = color }
    }
}
