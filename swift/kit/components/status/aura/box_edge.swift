import Foundation

/// Finds places on the edge of the glass.

struct EdgePlace {
    let point: SIMD2<Double>
    /// The direction away from the glass.
    let away: SIMD2<Double>
}

/// The edge of a box with round corners. The way around starts at the left end of the top edge, and goes to the right.
struct BoxEdge {
    let length: Double
    private let pieces: [Piece]

    init(width: Double, height: Double, corner: Double) {
        let radius = min(corner, width / 2, height / 2)
        let (right, bottom) = (width - radius, height - radius)
        pieces = [
            .LINE(from: SIMD2(radius, 0), side: 0, length: right - radius),
            .CORNER(middle: SIMD2(right, radius), side: 0, radius: radius),
            .LINE(from: SIMD2(width, radius), side: 1, length: bottom - radius),
            .CORNER(middle: SIMD2(right, bottom), side: 1, radius: radius),
            .LINE(from: SIMD2(right, height), side: 2, length: right - radius),
            .CORNER(middle: SIMD2(radius, bottom), side: 2, radius: radius),
            .LINE(from: SIMD2(0, bottom), side: 3, length: bottom - radius),
            .CORNER(middle: SIMD2(radius, radius), side: 3, radius: radius),
        ]
        length = pieces.reduce(0) { $0 + $1.length }
    }

    /// Takes the share of the way around, from 0 to 1.
    func find_place(_ share: Double) -> EdgePlace {
        var rest = share * length
        for piece in pieces {
            if rest < piece.length { return piece.find_place(rest / piece.length) }
            rest -= piece.length
        }
        return pieces[0].find_place(0)
    }
}

/// The sides are 0 at the top, 1 at the right, 2 at the bottom and 3 at the left.
private enum Piece {
    case LINE(from: SIMD2<Double>, side: Double, length: Double)
    case CORNER(middle: SIMD2<Double>, side: Double, radius: Double)

    var length: Double {
        switch self {
        case .LINE(_, _, let length): max(0, length)
        case .CORNER(_, _, let radius): _QUARTER_TURN * radius
        }
    }

    func find_place(_ share: Double) -> EdgePlace {
        switch self {
        case .LINE(let from, let side, let length):
            let angle = side * _QUARTER_TURN
            let along = SIMD2(cos(angle), sin(angle))
            return EdgePlace(point: from + along * length * share, away: SIMD2(along.y, -along.x))
        case .CORNER(let middle, let side, let radius):
            let angle = (side - 1 + share) * _QUARTER_TURN
            let away = SIMD2(cos(angle), sin(angle))
            return EdgePlace(point: middle + away * radius, away: away)
        }
    }
}

private let _QUARTER_TURN = Double.pi / 2
