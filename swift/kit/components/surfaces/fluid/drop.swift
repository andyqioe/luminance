import Foundation

/// The drops of a `Fluid`. Each one has springs for its place and its size, and some waves on its edge.

struct SpringForce {
    let stiffness: Double
    let damping: Double
}

struct DropSpring {
    var position: Double
    var velocity = 0.0
    var target: Double

    init(_ position: Double) {
        self.position = position
        target = position
    }

    var energy: Double { abs(target - position) + abs(velocity) * 0.05 }

    mutating func move(_ force: SpringForce, step_s: Double) {
        let pull = (target - position) * force.stiffness - velocity * force.damping
        velocity += pull * step_s
        position += velocity * step_s
    }

    mutating func limit(_ most: Double) {
        position = min(max(position, -most), most)
    }

    mutating func settle() {
        position = target
        velocity = 0
    }
}

/// A standing wave on the edge of a drop.
struct DropWave {
    /// The number of its crests.
    let order: Double
    var cosine = DropSpring(0)
    var sine = DropSpring(0)
}

struct Drop: Identifiable {
    let id: AnyHashable
    /// Its middle and its size.
    var x: DropSpring
    var y: DropSpring
    var width: DropSpring
    var height: DropSpring
    var waves = [2, 3, 4].map { DropWave(order: $0) }
    var tint = ColorToken.LG_FIELD_GLASS
    /// The place of its view.
    var home: CGRect
    /// The drop that this one flows back into, after its view went away.
    var parent: AnyHashable?
    /// The drops that a neck joins to this one.
    var partners: Set<AnyHashable> = []

    init(id: AnyHashable, home: CGRect) {
        self.id = id
        self.home = home
        x = DropSpring(home.midX)
        y = DropSpring(home.midY)
        width = DropSpring(home.width)
        height = DropSpring(home.height)
    }

    /// Makes a drop that comes out of another drop.
    init(id: AnyHashable, home: CGRect, from parent: Drop) {
        self.init(id: id, home: home)
        let side = min(home.width, home.height) * _BIRTH_SHARE
        x.position = parent.x.position
        y.position = parent.y.position
        width.position = side
        height.position = side
    }

    var middle: CGPoint { CGPoint(x: x.position, y: y.position) }
    var shorter_side: Double { max(1, min(width.position, height.position)) }
    var frame: CGRect { CGRect(x: x.position - width.position / 2, y: y.position - height.position / 2, width: width.position, height: height.position) }

    var energy: Double {
        let springs = [x, y, width, height] + waves.flatMap { [$0.cosine, $0.sine] }
        return springs.map(\.energy).max() ?? 0
    }

    mutating func aim(_ box: CGRect) {
        x.target = box.midX
        y.target = box.midY
        width.target = box.width
        height.target = box.height
    }

    /// Moves the drop at once, without a wobble.
    mutating func shift(_ offset: CGSize) {
        x.position += offset.width
        y.position += offset.height
    }

    /// Hits the edge. The angle is where, and the speed is how fast the edge moves out there, in px per second.
    mutating func kick(angle: Double, speed: Double) {
        for index in waves.indices {
            let order = waves[index].order
            let share = speed / pow(order - 1, 1.5)
            waves[index].cosine.velocity += share * cos(order * angle)
            waves[index].sine.velocity += share * sin(order * angle)
        }
    }

    mutating func move(_ step_s: Double, design: Design) {
        let place_force = SpringForce(stiffness: design[.FLUID_STIFFNESS], damping: design[.FLUID_DAMPING])
        x.move(place_force, step_s: step_s)
        y.move(place_force, step_s: step_s)
        width.move(_SIZE_FORCE, step_s: step_s)
        height.move(_SIZE_FORCE, step_s: step_s)

        let most = shorter_side * design[.FLUID_STRETCH]
        _aim_stretch(most)
        for index in waves.indices {
            let order = waves[index].order
            let force = _find_force(order, design: design)
            waves[index].cosine.move(force, step_s: step_s)
            waves[index].sine.move(force, step_s: step_s)
            // Waves with more crests are smaller, so the edge stays round.
            waves[index].cosine.limit(most / pow(order - 1, 1.8))
            waves[index].sine.limit(most / pow(order - 1, 1.8))
        }
    }

    mutating func settle() {
        x.settle()
        y.settle()
        width.settle()
        height.settle()
        waves = waves.map { DropWave(order: $0.order) }
    }

    /// The space between two drops, in px.
    func measure_gap(to other: Drop) -> Double {
        let across = abs(x.position - other.x.position) - (width.position + other.width.position) / 2
        let down = abs(y.position - other.y.position) - (height.position + other.height.position) / 2
        return hypot(max(0, across), max(0, down))
    }

    /// A drop that moves fast is longer in the direction of its movement.
    private mutating func _aim_stretch(_ most: Double) {
        let stretch = min(most, hypot(x.velocity, y.velocity) * _STRETCH_S)
        let angle = atan2(y.velocity, x.velocity)
        waves[0].cosine.target = stretch * cos(2 * angle)
        waves[0].sine.target = stretch * sin(2 * angle)
    }

    /// The rate of a wave follows the rule for a free drop of water: more crests and a smaller drop are faster.
    private func _find_force(_ order: Double, design: Design) -> SpringForce {
        let size_rate = min(1.6, max(0.55, pow(_BASE_SIZE_PX / shorter_side, 0.75)))
        let rate = design[.FLUID_WOBBLE] * size_rate * sqrt(order * (order - 1) * (order + 2) / 8)
        return SpringForce(stiffness: rate * rate, damping: 2 * design[.FLUID_THICKNESS] * rate)
    }
}

private let _SIZE_FORCE = SpringForce(stiffness: 240, damping: 19)
private let _BASE_SIZE_PX = 44.0
private let _STRETCH_S = 0.018
private let _BIRTH_SHARE = 0.45
