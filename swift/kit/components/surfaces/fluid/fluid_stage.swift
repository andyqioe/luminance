import Foundation
import Observation

/// A ring that goes out from the place of a press.
struct Ring {
    let place: CGPoint
    var age_s = 0.0
}

/// Moves the drops of a `Fluid`. It works only while something moves.
@MainActor
@Observable
final class FluidStage {
    private(set) var drops: [Drop] = []
    private(set) var rings: [Ring] = []
    private(set) var is_moving = false
    @ObservationIgnored private var last: Date?
    /// The first views are in their places at the start. Only later views come out of a drop.
    @ObservationIgnored private var has_started = false

    /// A view is at this place now, so its drop flows there.
    func place(_ id: AnyHashable, at home: CGRect) {
        guard let index = _find(id) else { return _add_drop(id, at: home) }
        drops[index].home = home
        drops[index].parent = nil
        drops[index].aim(home)
        _wake()
    }

    func paint(_ id: AnyHashable, with tint: ColorToken) {
        guard let index = _find(id), drops[index].tint != tint else { return }
        drops[index].tint = tint
        _wake()
    }

    /// A drop without a view flows back into the nearest drop.
    func release(_ id: AnyHashable) {
        guard let index = _find(id) else { return }
        guard let parent = _find_nearest(drops[index]) else {
            drops = []
            return
        }
        drops[index].parent = parent.id
        _wake()
    }

    /// When the water itself moves in the app, the drops stay where they were, and then flow.
    func hold_place(_ offset: CGSize) {
        for index in drops.indices { drops[index].shift(offset) }
        _wake()
    }

    func press(at place: CGPoint, design: Design) {
        guard let index = drops.firstIndex(where: { $0.frame.contains(place) }) else { return }
        let middle = drops[index].middle
        rings.append(Ring(place: place))
        drops[index].kick(angle: atan2(place.y - middle.y, place.x - middle.x), speed: -_PRESS_KICK * design[.FLUID_KICK])
        _wake()
    }

    /// A person pulls a drop. It gets harder with distance, as a skin of water does.
    func pull(_ id: AnyHashable, by offset: CGSize, design: Design) {
        guard let index = _find(id) else { return }
        let (length, reach) = (max(1, hypot(offset.width, offset.height)), design[.FLUID_PULL])
        let share = reach * (1 - exp(-length / reach)) / length
        drops[index].aim(drops[index].home.offsetBy(dx: offset.width * share, dy: offset.height * share))
        _wake()
    }

    func advance(to date: Date, design: Design, has_less_motion: Bool) {
        let elapsed_s = min(_LONGEST_FRAME_S, max(_STEP_S, date.timeIntervalSince(last ?? date)))
        last = date
        has_started = true
        if has_less_motion { return _settle() }
        _return_drops()
        _move_drops(elapsed_s, design: design)
        _watch_necks(design)
        rings = rings.map { Ring(place: $0.place, age_s: $0.age_s + elapsed_s) }.filter { $0.age_s < _RING_LIFE_S }
        let is_wet = !rings.isEmpty || drops.contains { $0.parent != nil }
        is_moving = is_wet || drops.contains { $0.energy > _REST_ENERGY }
    }

    private func _find(_ id: AnyHashable) -> Int? {
        drops.firstIndex { $0.id == id }
    }

    private func _wake() {
        if is_moving { return }
        last = nil
        is_moving = true
    }

    private func _add_drop(_ id: AnyHashable, at home: CGRect) {
        let drop = Drop(id: id, home: home)
        let parent = has_started ? _find_nearest(drop) : nil
        drops.append(parent.map { Drop(id: id, home: home, from: $0) } ?? drop)
        _wake()
    }

    private func _find_nearest(_ drop: Drop) -> Drop? {
        let others = drops.filter { $0.id != drop.id && $0.parent == nil }
        return others.min { drop.measure_gap(to: $0) < drop.measure_gap(to: $1) }
    }

    private func _settle() {
        drops.removeAll { $0.parent != nil }
        for index in drops.indices { drops[index].settle() }
        rings = []
        is_moving = false
    }

    /// Drops without a view go to their parent, and end there.
    private func _return_drops() {
        for index in drops.indices {
            guard let parent = drops[index].parent, let target = _find(parent) else { continue }
            drops[index].aim(CGRect(x: drops[target].middle.x - 1, y: drops[target].middle.y - 1, width: 2, height: 2))
        }
        drops.removeAll { $0.parent != nil && max($0.width.position, $0.height.position) < 8 }
    }

    private func _move_drops(_ elapsed_s: Double, design: Design) {
        for _ in 0..<Int((elapsed_s / _STEP_S).rounded()) {
            for index in drops.indices { drops[index].move(_STEP_S, design: design) }
        }
    }

    private func _watch_necks(_ design: Design) {
        for first in drops.indices {
            for second in drops.indices where second > first { _watch_neck(first, second, design: design) }
        }
    }

    /// When a neck breaks or closes, its pull goes into the two drops, and they shake.
    private func _watch_neck(_ first: Int, _ second: Int, design: Design) {
        let (drop, other) = (drops[first], drops[second])
        let is_joined = drop.measure_gap(to: other) < design[.FLUID_NECK] / 2
        if is_joined == drop.partners.contains(other.id) { return }

        if is_joined { drops[first].partners.insert(other.id) } else { drops[first].partners.remove(other.id) }
        let angle = atan2(other.middle.y - drop.middle.y, other.middle.x - drop.middle.x)
        let speed = (is_joined ? _JOIN_KICK : -_JOIN_KICK) * design[.FLUID_KICK]
        drops[first].kick(angle: angle, speed: speed)
        drops[second].kick(angle: angle + .pi, speed: speed)
    }
}

private let _STEP_S = 1.0 / 240
private let _LONGEST_FRAME_S = 1.0 / 24
private let _REST_ENERGY = 0.12
private let _JOIN_KICK = 210.0
private let _PRESS_KICK = 260.0
private let _RING_LIFE_S = 1.6
