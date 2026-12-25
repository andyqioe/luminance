import SwiftUI

/// Finds the edge of the water with marching squares.

/// The distance to the edge of the water at each point of a grid, in px. It is negative inside.
private struct WaterField {
    let origin: CGPoint
    let columns: Int
    let rows: Int
    private(set) var distances: [Double]

    init(_ drops: [Drop], neck: Double) {
        let box = drops.reduce(CGRect.null) { $0.union($1.frame) }.insetBy(dx: -_BORDER_PX, dy: -_BORDER_PX)
        origin = box.origin
        columns = Int(box.width / _PITCH_PX) + 2
        rows = Int(box.height / _PITCH_PX) + 2
        let shapes = drops.map(DropShape.init)
        distances = [Double](repeating: 0, count: columns * rows)
        for index in distances.indices {
            let point = CGPoint(x: origin.x + Double(index % columns) * _PITCH_PX, y: origin.y + Double(index / columns) * _PITCH_PX)
            distances[index] = shapes.reduce(_FAR_PX) { _join_distances($0, $1.measure(point, neck: neck), neck: neck) }
        }
        _close_border()
    }

    /// Keeps the water inside the grid, because its edge must be a closed line.
    private mutating func _close_border() {
        for column in 0..<columns {
            _seal(column)
            _seal(column + (rows - 1) * columns)
        }
        for row in 0..<rows {
            _seal(row * columns)
            _seal(row * columns + columns - 1)
        }
    }

    private mutating func _seal(_ index: Int) {
        distances[index] = max(_PITCH_PX, distances[index])
    }

    func is_inside(_ index: Int) -> Bool { distances[index] < 0 }

    /// Each point of the grid has two edges: number `2n` goes right and number `2n + 1` goes down.
    func place_edge(_ edge: Int) -> CGPoint {
        let start = edge / 2
        let is_down = edge % 2 == 1
        let (from, to) = (distances[start], distances[start + (is_down ? columns : 1)])
        let share = from == to ? 0 : from / (from - to)
        let column = Double(start % columns) + (is_down ? 0 : share)
        let row = Double(start / columns) + (is_down ? share : 0)
        return CGPoint(x: origin.x + column * _PITCH_PX, y: origin.y + row * _PITCH_PX)
    }
}

/// Joins two distances with a smooth neck, as surface tension does. The shader has the same rule.
private func _join_distances(_ first: Double, _ second: Double, neck: Double) -> Double {
    let overlap = max(neck - abs(first - second), 0) / neck
    return min(first, second) - overlap * overlap * neck / 4
}

/// The numbers of one drop that its shape needs.
private struct DropShape {
    private let middle: CGPoint
    private let half_width: Double
    private let half_height: Double
    private let radius: Double
    private let waves: [DropWave]

    init(_ drop: Drop) {
        middle = drop.middle
        half_width = max(1, drop.width.position / 2)
        half_height = max(1, drop.height.position / 2)
        radius = min(half_width, half_height)
        // A small wave does not show, and it takes time.
        waves = drop.waves.filter { hypot($0.cosine.position, $0.sine.position) > _LEAST_WAVE_PX }
    }

    func measure(_ point: CGPoint, neck: Double) -> Double {
        let (across, down) = (point.x - middle.x, point.y - middle.y)
        let (side_x, side_y) = (abs(across) - half_width + radius, abs(down) - half_height + radius)
        let distance = hypot(max(side_x, 0), max(side_y, 0)) + min(max(side_x, side_y), 0) - radius
        let has_swell = !waves.isEmpty && distance < neck * 2
        return has_swell ? distance - _find_swell(across / half_width, down / half_height) : distance
    }

    private func _find_swell(_ across: Double, _ down: Double) -> Double {
        let reach = min(1, across * across + down * down)
        let angle = atan2(down, across)
        return reach * waves.reduce(0) { $0 + $1.cosine.position * cos($1.order * angle) + $1.sine.position * sin($1.order * angle) }
    }
}

private enum Side {
    case TOP, RIGHT, BOTTOM, LEFT

    func number_edge(_ corner: Int, columns: Int) -> Int {
        switch self {
        case .TOP: corner * 2
        case .RIGHT: (corner + 1) * 2 + 1
        case .BOTTOM: (corner + columns) * 2
        case .LEFT: corner * 2 + 1
        }
    }
}

/// The line in a square for each set of corners that are inside. The bits are top left, top right, bottom right, bottom left.
private let _SQUARE_LINES: [[(from: Side, to: Side)]] = [
    [],
    [(.LEFT, .TOP)],
    [(.TOP, .RIGHT)],
    [(.LEFT, .RIGHT)],
    [(.RIGHT, .BOTTOM)],
    [(.LEFT, .TOP), (.RIGHT, .BOTTOM)],
    [(.TOP, .BOTTOM)],
    [(.LEFT, .BOTTOM)],
    [(.BOTTOM, .LEFT)],
    [(.BOTTOM, .TOP)],
    [(.TOP, .RIGHT), (.BOTTOM, .LEFT)],
    [(.BOTTOM, .RIGHT)],
    [(.RIGHT, .LEFT)],
    [(.RIGHT, .TOP)],
    [(.TOP, .LEFT)],
    [],
]

private let _PITCH_PX = 4.0
private let _BORDER_PX = 16.0
private let _FAR_PX = 1e4
private let _LEAST_WAVE_PX = 0.05

/// The edge of the water, as a shape for the glass of the system.
struct WaterOutline: Shape {
    private let outline: Path

    init(_ drops: [Drop], neck: Double) {
        outline = drops.isEmpty ? Path() : _trace_edge(WaterField(drops, neck: neck))
    }

    nonisolated func path(in rect: CGRect) -> Path { outline }
}

private func _trace_edge(_ field: WaterField) -> Path {
    var links = _link_edges(field)
    var outline = Path()
    while let first = links.keys.first {
        _add_loop(_take_loop(&links, from: first).map(field.place_edge), to: &outline)
    }
    return outline
}

private func _link_edges(_ field: WaterField) -> [Int: Int] {
    var links: [Int: Int] = [:]
    for corner in 0..<field.columns * (field.rows - 1) where corner % field.columns != field.columns - 1 {
        let below = corner + field.columns
        let corners = [corner, corner + 1, below + 1, below]
        let square = corners.enumerated().reduce(0) { $0 + (field.is_inside($1.element) ? 1 << $1.offset : 0) }
        for (from, to) in _SQUARE_LINES[square] {
            links[from.number_edge(corner, columns: field.columns)] = to.number_edge(corner, columns: field.columns)
        }
    }
    return links
}

private func _take_loop(_ links: inout [Int: Int], from first: Int) -> [Int] {
    var loop: [Int] = []
    var edge = first
    while let next = links.removeValue(forKey: edge) {
        loop.append(edge)
        edge = next
    }
    return loop
}

/// Adds a closed curve with the points as its handles, which removes the steps of the grid.
private func _add_loop(_ points: [CGPoint], to outline: inout Path) {
    guard let first = points.first, let last = points.last else { return }
    outline.move(to: _find_middle(last, first))
    for (index, point) in points.enumerated() {
        let next = index + 1 < points.count ? points[index + 1] : first
        outline.addQuadCurve(to: _find_middle(point, next), control: point)
    }
    outline.closeSubpath()
}

private func _find_middle(_ from: CGPoint, _ to: CGPoint) -> CGPoint {
    CGPoint(x: (from.x + to.x) / 2, y: (from.y + to.y) / 2)
}
