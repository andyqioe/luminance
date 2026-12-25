import SwiftUI
import Testing

@testable import luminance

@Suite struct ShapeTests {
    @Test("The places go around the box with even steps")
    func goes_around() {
        let edge = BoxEdge(width: 200, height: 60, corner: 30)
        #expect(abs(edge.length - (2 * 140 + 2 * Double.pi * 30)) < 0.001)

        let start = edge.find_place(0)
        #expect(start.point == SIMD2(30, 0))
        #expect(start.away == SIMD2(0, -1))

        // Each place is on the edge, and a step along the edge is as long as its share.
        for index in 0..<100 {
            let (here, next) = (edge.find_place(Double(index) / 100), edge.find_place(Double(index + 1) / 100))
            let step = next.point - here.point
            #expect(abs((step * step).sum().squareRoot() - edge.length / 100) < 0.2)
        }
    }

    @Test("Two drops that are far from each other stay two")
    func keeps_apart() {
        let drops = [_make_drop(x: 0), _make_drop(x: 60)]
        #expect(_count_loops(WaterOutline(drops, neck: 30)) == 2)
    }

    @Test("Two drops that are near each other are one")
    func joins_drops() {
        let drops = [_make_drop(x: 0), _make_drop(x: 48)]
        let outline = WaterOutline(drops, neck: 30)
        #expect(_count_loops(outline) == 1)
        #expect(outline.path(in: .zero).contains(CGPoint(x: 44, y: 20)))
    }

    private func _make_drop(x: Double) -> Drop {
        Drop(id: x, home: CGRect(x: x, y: 0, width: 40, height: 40))
    }

    private func _count_loops(_ outline: WaterOutline) -> Int {
        var count = 0
        outline.path(in: .zero).forEach { if case .closeSubpath = $0 { count += 1 } }
        return count
    }
}

@MainActor
@Suite struct FluidTests {
    @Test("A new drop comes out of the nearest one, and flows back into it")
    func splits_drop() {
        let stage = FluidStage()
        stage.place("share", at: CGRect(x: 0, y: 0, width: 80, height: 40))
        _run(stage, seconds: 2)
        #expect(!stage.is_moving)

        stage.place("mail", at: CGRect(x: 100, y: 0, width: 40, height: 40))
        #expect(stage.drops[1].middle == CGPoint(x: 40, y: 20))
        _run(stage, seconds: 3)
        #expect(!stage.is_moving)
        #expect(abs(stage.drops[1].middle.x - 120) < 1)

        stage.release("mail")
        _run(stage, seconds: 3)
        #expect(stage.drops.map(\.id) == ["share"])
        #expect(!stage.is_moving)
    }

    @Test("No drop stays when all of the buttons go away together")
    func clears_drops() {
        let stage = FluidStage()
        stage.place("share", at: CGRect(x: 0, y: 0, width: 80, height: 40))
        stage.place("mail", at: CGRect(x: 100, y: 0, width: 40, height: 40))
        _run(stage, seconds: 1)
        stage.release("share")
        stage.release("mail")
        _run(stage, seconds: 1)
        #expect(stage.drops.isEmpty)
        #expect(!stage.is_moving)
    }

    private func _run(_ stage: FluidStage, seconds: Double) {
        let start = Date.now
        for index in 0..<Int(seconds * 60) {
            stage.advance(to: start.addingTimeInterval(Double(index) / 60), design: .SUNSET, has_less_motion: false)
        }
    }
}
