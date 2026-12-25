import Foundation
import simd

/// The colours of the spectrum, as the eye sees them.

/// One bell of a curve.
private struct Lobe {
    let height: Double
    let center: Double
    let below: Double
    let above: Double

    func measure(_ wave_nm: Double) -> Double {
        let away = (wave_nm - center) / (wave_nm < center ? below : above)
        return height * exp(-0.5 * away * away)
    }
}

private let _FIRST_WAVE_NM = 415.0
private let _LAST_WAVE_NM = 655.0

/// How the eye sees each wavelength: the CIE 1931 curves, as sums of bells (Wyman, Sloan and Shirley, 2013).
private let _EYE_CURVES = [
    [
        Lobe(height: 1.056, center: 599.8, below: 37.9, above: 31),
        Lobe(height: 0.362, center: 442, below: 16, above: 26.7),
        Lobe(height: -0.065, center: 501.1, below: 20.4, above: 26.2),
    ],
    [
        Lobe(height: 0.821, center: 568.8, below: 46.9, above: 40.5),
        Lobe(height: 0.286, center: 530.9, below: 16.3, above: 31.1),
    ],
    [
        Lobe(height: 1.217, center: 437, below: 11.8, above: 36),
        Lobe(height: 0.681, center: 459, below: 26, above: 13.8),
    ],
]

/// From the CIE curves to the red, green and blue of a screen.
private let _SCREEN_ROWS = [
    SIMD3(3.2406, -1.5372, -0.4986),
    SIMD3(-0.9689, 1.8758, 0.0415),
    SIMD3(0.0557, -0.204, 1.057),
]

private func _find_color(_ wave_nm: Double) -> SIMD3<Double> {
    let levels = _EYE_CURVES.map { lobes in lobes.reduce(0) { $0 + $1.measure(wave_nm) } }
    let eye = SIMD3(levels[0], levels[1], levels[2])
    return SIMD3(dot(_SCREEN_ROWS[0], eye), dot(_SCREEN_ROWS[1], eye), dot(_SCREEN_ROWS[2], eye))
}

/// Cuts white light into slices of equal width, from violet to red. Each one has the colour that it adds, and its wavelength in micrometres.
/// All slices together make white.
func list_bands(count: Int) -> [SIMD4<Float>] {
    let step_nm = (_LAST_WAVE_NM - _FIRST_WAVE_NM) / Double(count - 1)
    let waves_nm = (0..<count).map { _FIRST_WAVE_NM + Double($0) * step_nm }
    let colors = waves_nm.map(_find_color)
    let total = colors.reduce(SIMD3()) { $0 + $1 }
    return zip(waves_nm, colors).map { wave_nm, color in
        SIMD4(SIMD3<Float>(color / total), Float(wave_nm / 1000))
    }
}
