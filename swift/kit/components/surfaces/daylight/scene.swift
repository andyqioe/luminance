import SwiftUI
import simd

/// Everything that decides how the wall looks. All of it comes from the tokens, so a view can change it while the app runs.
struct WallScene: Equatable {
    let design: Design
    let theme: ColorScheme

    /// All numbers of the wall. The shaders get them as `Numbers`.
    var numbers: [Float] {
        _WALL_NUMBERS.map { Float(design[$0]) }
    }

    /// The colours of the paint in OKLab, and how much of the wall each one takes.
    var paints: [SIMD4<Float>] {
        _PAINTS.map { paint, amount in
            SIMD4(design[paint][theme].enter_oklab(), Float(design[amount]))
        }
    }

    var lamps: Lamps {
        Lamps(sky: _light(.SKY), glow: _light(.GLOW), sun: _light(.SUN), halo: _light(.HALO))
    }

    /// The strokes stay on the wall until one of these values changes.
    var paint_key: PaintKey {
        PaintKey(numbers: _STROKE_NUMBERS.map { design[$0] }, paints: paints)
    }

    /// The theme decides the time of the day, and so the strength of each light.
    private func _light(_ lamp: Lamp) -> SIMD3<Float> {
        design[lamp.color][theme].find_light() * Float(design[lamp.strength.pick(theme)])
    }
}

struct PaintKey: Equatable {
    let numbers: [Double]
    let paints: [SIMD4<Float>]
}

/// The colours of the lights, multiplied by their strength. The same as `Lamps` in the shader.
struct Lamps {
    let sky: SIMD3<Float>
    let glow: SIMD3<Float>
    let sun: SIMD3<Float>
    let halo: SIMD3<Float>
}

/// The light that is everywhere, a low sun, the sunlight through the water, and the light that goes far into the wall.
private enum Lamp {
    case SKY, GLOW, SUN, HALO

    var color: ColorToken {
        switch self {
        case .SKY: .DAYLIGHT_SKY
        case .GLOW: .DAYLIGHT_GLOW
        case .SUN: .DAYLIGHT_SUN
        case .HALO: .DAYLIGHT_HALO
        }
    }

    var strength: ThemeNumber {
        switch self {
        case .SKY: ThemeNumber(day: .DAYLIGHT_SKY_DAY, dusk: .DAYLIGHT_SKY_DUSK)
        case .GLOW: ThemeNumber(day: .DAYLIGHT_GLOW_DAY, dusk: .DAYLIGHT_GLOW_DUSK)
        case .SUN: ThemeNumber(day: .DAYLIGHT_SUN_DAY, dusk: .DAYLIGHT_SUN_DUSK)
        case .HALO: ThemeNumber(day: .DAYLIGHT_HALO_DAY, dusk: .DAYLIGHT_HALO_DUSK)
        }
    }
}

private let _PAINTS: [(ColorToken, NumberToken)] = [
    (.DAYLIGHT_PAINT_1, .DAYLIGHT_AMOUNT_1),
    (.DAYLIGHT_PAINT_2, .DAYLIGHT_AMOUNT_2),
    (.DAYLIGHT_PAINT_3, .DAYLIGHT_AMOUNT_3),
    (.DAYLIGHT_PAINT_4, .DAYLIGHT_AMOUNT_4),
    (.DAYLIGHT_PAINT_5, .DAYLIGHT_AMOUNT_5),
    (.DAYLIGHT_PAINT_6, .DAYLIGHT_AMOUNT_6),
]

/// `numbers.h` has the same order, because the tokens make it.
private let _WALL_NUMBERS = NumberToken.allCases.filter { $0.rawValue.hasPrefix("daylight_") }
private let _STROKE_NUMBERS = _WALL_NUMBERS.filter { $0.rawValue.contains("_stroke_") || $0.rawValue.contains("_pattern_") }

extension Rgba {
    /// A screen shows dark colours with more numbers than light has, so the light needs this change.
    func find_light() -> SIMD3<Float> {
        SIMD3(_find_level(red), _find_level(green), _find_level(blue))
    }

    /// OKLab keeps the lightness of a mixture even, so only the hue moves.
    func enter_oklab() -> SIMD3<Float> {
        let light = find_light()
        let cone = SIMD3(
            cbrt(dot(light, SIMD3(0.4122214708, 0.5363325363, 0.0514459929))),
            cbrt(dot(light, SIMD3(0.2119034982, 0.6806995451, 0.1073969566))),
            cbrt(dot(light, SIMD3(0.0883024619, 0.2817188376, 0.6299787005))))
        return SIMD3(
            dot(cone, SIMD3(0.2104542553, 0.793617785, -0.0040720468)),
            dot(cone, SIMD3(1.9779984951, -2.428592205, 0.4505937099)),
            dot(cone, SIMD3(0.0259040371, 0.7827717662, -0.808675766)))
    }

    private func _find_level(_ channel: Double) -> Float {
        let share = channel / 255
        return Float(share <= 0.04045 ? share / 12.92 : pow((share + 0.055) / 1.055, 2.4))
    }
}
