import SwiftUI

/// The light around the glass: many small glows in a row along the edge. Each one goes to nothing at its border, so no straight edge can show.

/// What the light depends on.
struct AuraScene: Equatable {
    let design: Design
    let theme: ColorScheme
    let size: CGSize
    let corner: Double

    var voice: [Rgba] { _list_colors(_VOICE) }
    var thought: [Rgba] { _list_colors(_THOUGHT) }

    private func _list_colors(_ tokens: [ColorToken]) -> [Rgba] {
        tokens.map { design[$0][theme] }
    }
}

/// The moment of one picture.
struct AuraMoment {
    var time_s = 0.0
    /// The loudness of the voice, from 0 to 1.
    var level = 0.0
}

/// One small glow on the edge.
private struct Spot {
    let color: Rgba
    let size: Double
    /// How far the glow is from the edge of the glass.
    var reach = 0.0
    let strength: Double
}

enum AuraLight {
    /// The voice moves the full edge: waves of warm light go out from the glass and come back.
    case VOICE
    /// One thin line of cool light is around the full edge. A bright part runs through it, and becomes weaker to its tail.
    case LINE
    /// The head of the line also lights the wall around it.
    case HALO
    /// For a person who wants less motion: the same line, with the same strength at each place.
    case STILL_LINE

    /// How far the light can go from the glass.
    func find_extent(_ design: Design) -> Double {
        switch self {
        case .VOICE: design[.AURA_VOICE_SIZE] + design[.AURA_VOICE_GROWTH] + design[.AURA_VOICE_REACH]
        case .LINE, .STILL_LINE: design[.AURA_THINK_SIZE]
        case .HALO: design[.AURA_THINK_HALO]
        }
    }

    /// Lists the glows for the shader: the place, the size, the colour and the strength of each one.
    /// A light that moves takes all its glows with it, so it does not flicker.
    func list_glows(_ scene: AuraScene, moment: AuraMoment, presence: Double, margin: Double) -> [Float] {
        let edge = BoxEdge(width: scene.size.width, height: scene.size.height, corner: scene.corner)
        let count = (edge.length / max(2, _find_size(scene.design) * _SPACING)).rounded(.up)
        let spacing = edge.length / count
        let start = self == .VOICE ? 0 : moment.time_s / scene.design[.AURA_THINK_TIME]
        return (0..<Int(count)).flatMap { index -> [Float] in
            let lag = Double(index) / count
            let spot = _find_spot(lag, scene: scene, moment: moment)
            let place = edge.find_place(_wrap(start - lag))
            let point = place.point + place.away * spot.reach + margin
            let strength = spot.strength * presence * spacing / spot.size
            let color = spot.color
            return [point.x, point.y, spot.size, color.red / 255, color.green / 255, color.blue / 255, strength].map { Float($0) }
        }
    }

    private func _find_size(_ design: Design) -> Double {
        switch self {
        case .VOICE: design[.AURA_VOICE_SIZE]
        case .LINE, .STILL_LINE: design[.AURA_THINK_SIZE]
        case .HALO: design[.AURA_THINK_HALO]
        }
    }

    /// Takes the share of the edge between the start of the light and the glow, against the direction of the movement.
    private func _find_spot(_ lag: Double, scene: AuraScene, moment: AuraMoment) -> Spot {
        switch self {
        case .VOICE: _listen(lag, scene: scene, moment: moment)
        case .LINE: _run_line(lag, scene: scene)
        case .HALO: _run_halo(lag, scene: scene)
        case .STILL_LINE: _hold_line(lag, scene: scene)
        }
    }

    private func _listen(_ lag: Double, scene: AuraScene, moment: AuraMoment) -> Spot {
        let design = scene.design
        let (waves, speed) = (design[.AURA_VOICE_WAVES], design[.AURA_VOICE_SPEED])
        let forward = sin(_FULL_TURN * (waves * lag + speed * moment.time_s))
        let back = sin(_FULL_TURN * ((waves + 1) * lag - speed * 0.7 * moment.time_s) + 1.3)
        let loud = moment.level * (0.5 + 0.25 * (forward + back) + 0.25)
        let colors = scene.voice
        return Spot(
            color: _mix_row(colors, _wrap(lag + moment.time_s / design[.AURA_VOICE_TURN]) * Double(colors.count)),
            size: design[.AURA_VOICE_SIZE] + design[.AURA_VOICE_GROWTH] * loud,
            reach: design[.AURA_VOICE_REACH] * loud,
            strength: design[.AURA_VOICE_STRENGTH] * (0.35 + 0.65 * loud))
    }

    private func _run_line(_ lag: Double, scene: AuraScene) -> Spot {
        let design = scene.design
        let (tail, rest) = (design[.AURA_THINK_TAIL], design[.AURA_THINK_REST])
        let bright = _find_rise(lag) * exp(-lag / tail) * (1 - lag)
        let colors = scene.thought
        let place = min(lag / (2 * tail), 1) * (Double(colors.count) - 1.001)
        return Spot(color: _mix_row(colors, place), size: design[.AURA_THINK_SIZE], strength: design[.AURA_THINK_STRENGTH] * (rest + (1 - rest) * bright))
    }

    private func _run_halo(_ lag: Double, scene: AuraScene) -> Spot {
        let strength = scene.design[.AURA_THINK_GLOW] * _find_rise(lag) * exp(-lag / _HALO_TAIL)
        return Spot(color: scene.thought[0], size: scene.design[.AURA_THINK_HALO], strength: strength)
    }

    private func _hold_line(_ lag: Double, scene: AuraScene) -> Spot {
        let colors = scene.thought
        return Spot(
            color: _mix_row(colors, lag * Double(colors.count)),
            size: scene.design[.AURA_THINK_SIZE],
            strength: scene.design[.AURA_THINK_STRENGTH] * _STILL_SHARE)
    }
}

private let _VOICE: [ColorToken] = [.AURA_VOICE_1, .AURA_VOICE_2, .AURA_VOICE_3, .AURA_VOICE_4]
private let _THOUGHT: [ColorToken] = [.AURA_THOUGHT_1, .AURA_THOUGHT_2, .AURA_THOUGHT_3, .AURA_THOUGHT_4]
private let _FULL_TURN = 2 * Double.pi
/// Glows that are this share of their size apart look like one light.
private let _SPACING = 0.4
/// The line becomes bright over this share of the edge, and the light on the wall stays near its head.
private let _HEAD_RISE = 0.02
private let _HALO_TAIL = 0.05
/// A line that does not move is weaker than the head of the line that runs.
private let _STILL_SHARE = 0.4

private func _wrap(_ share: Double) -> Double {
    share - share.rounded(.down)
}

/// A light that runs starts soft, so its head has no hard border.
private func _find_rise(_ lag: Double) -> Double {
    1 - exp(-lag / _HEAD_RISE)
}

/// Finds the colour at one place of a row of colours.
private func _mix_row(_ colors: [Rgba], _ place: Double) -> Rgba {
    let index = Int(place)
    let (from, to) = (colors[index % colors.count], colors[(index + 1) % colors.count])
    let share = place - Double(index)
    return Rgba(
        from.red + (to.red - from.red) * share,
        from.green + (to.green - from.green) * share,
        from.blue + (to.blue - from.blue) * share)
}
