import Foundation
import Observation

/// What the app does now. The light of an aura shows it.
public enum AuraState: Hashable, Sendable {
    case IDLE, LISTENING, THINKING
}

/// Moves the light of an aura while there is some. It uses nothing when the app is idle.
@MainActor
@Observable
final class AuraStage {
    /// The glows of this moment, for the shader.
    private(set) var glows: [Float] = []
    /// The space around the glass that the light needs.
    private(set) var margin = 0.0
    private(set) var is_moving = false

    @ObservationIgnored private var state = AuraState.IDLE
    @ObservationIgnored private var target_level = 0.0
    @ObservationIgnored private var moment = AuraMoment()
    /// How much of each light shows, from 0 to 1.
    @ObservationIgnored private var voice = 0.0
    @ObservationIgnored private var thought = 0.0
    @ObservationIgnored private var last: Date?

    func show(_ state: AuraState, level: Double) {
        self.state = state
        target_level = level
        wake()
    }

    func wake() {
        if is_moving { return }
        last = nil
        is_moving = true
    }

    func advance(to date: Date, scene: AuraScene, has_less_motion: Bool) {
        let elapsed_s = min(_LONGEST_FRAME_S, max(0, date.timeIntervalSince(last ?? date)))
        last = date
        let rest = _move(elapsed_s, fade_s: scene.design[.AURA_FADE_TIME] / 3, has_less_motion: has_less_motion)
        _paint(scene, has_less_motion: has_less_motion)
        let is_running = state != .IDLE && !has_less_motion
        is_moving = is_running || rest > _LEAST_PRESENCE
    }

    /// Returns how far the light still is from its targets.
    private func _move(_ elapsed_s: Double, fade_s: Double, has_less_motion: Bool) -> Double {
        let voice_target = state == .LISTENING ? 1.0 : 0
        let thought_target = state == .THINKING ? 1.0 : 0
        voice = _approach(voice, voice_target, elapsed_s, over: fade_s)
        thought = _approach(thought, thought_target, elapsed_s, over: fade_s)
        moment.level = _approach(moment.level, target_level, elapsed_s, over: target_level > moment.level ? _RISE_S : _FALL_S)
        if !has_less_motion { moment.time_s += elapsed_s }
        return abs(voice_target - voice) + abs(thought_target - thought) + voice_target * abs(target_level - moment.level)
    }

    private func _paint(_ scene: AuraScene, has_less_motion: Bool) {
        let lights: [(light: AuraLight, presence: Double)] = [
            (.VOICE, voice),
            (has_less_motion ? .STILL_LINE : .LINE, thought),
            (.HALO, has_less_motion ? 0 : thought),
        ]
        let shown = lights.filter { $0.presence > _LEAST_PRESENCE }
        let margin = shown.map { $0.light.find_extent(scene.design) }.max()?.rounded(.up) ?? 0
        self.margin = margin
        glows = shown.flatMap { $0.light.list_glows(scene, moment: moment, presence: $0.presence, margin: margin) }
    }
}

/// The light follows a loud voice at once, and goes back slowly.
private let _RISE_S = 0.07
private let _FALL_S = 0.32
/// Less light than this does not show.
private let _LEAST_PRESENCE = 0.004
private let _LONGEST_FRAME_S = 0.1

/// Goes to a target, fast at first. After this time, about a third of the way remains.
private func _approach(_ from: Double, _ to: Double, _ elapsed_s: Double, over time_s: Double) -> Double {
    to + (from - to) * exp(-elapsed_s / time_s)
}
