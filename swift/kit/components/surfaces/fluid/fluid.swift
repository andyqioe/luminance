import SwiftUI

/// Turns buttons into one body of water. Each button is a drop.
///
/// ```swift
/// Fluid {
///     Button("Share", systemImage: "square.and.arrow.up") { is_open.toggle() }
///     if is_open {
///         Button("Mail", systemImage: "envelope") { send_mail() }
///     }
/// }
/// .buttonStyle(.luminance)
/// ```
///
/// Two drops that are near each other join with a neck. A new button comes out of the nearest drop and pinches off, and it flows back when it goes away.
/// A press makes a ring, and a person can pull a drop.
///
/// Use at most 6 drops, for one group of actions that opens and closes.
public struct Fluid<Content: View>: View {
    private let spacing: Double?
    private let content: Content
    @State private var stage = FluidStage()
    @Environment(\.design) private var design
    @Environment(\.accessibilityReduceMotion) private var has_less_motion

    /// - Parameter spacing: The space between two buttons at rest. Below half of `FLUID_NECK`, the drops are one body.
    public init(spacing: Double? = nil, @ViewBuilder content: () -> Content) {
        self.spacing = spacing
        self.content = content()
    }

    public var body: some View {
        HStack(spacing: spacing ?? design[.SPACE_5]) {
            ForEach(subviews: content) { DropHolder(stage: stage, id: $0.id, content: $0) }
        }
        .environment(\.is_in_drop, true)
        .background { WaterBody(drops: stage.drops, rings: stage.rings).padding(-_SPILL_PX) }
        .background { TouchField { _follow($0) } }
        .background { Clock(is_running: stage.is_moving) { stage.advance(to: $0, design: design, has_less_motion: has_less_motion) } }
        .coordinateSpace(.named(_SPACE))
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { old, new in _hold_place(old, new) }
    }

    private func _follow(_ event: TouchEvent) {
        if case .PRESS(let place) = event { stage.press(at: place, design: design) }
    }

    /// The water is in another place because it has more or fewer buttons. A page that scrolls does not change its size.
    private func _hold_place(_ old: CGRect, _ new: CGRect) {
        let has_moved = old.size != .zero && old.size != new.size
        if has_moved { stage.hold_place(CGSize(width: old.minX - new.minX, height: old.minY - new.minY)) }
    }
}

private let _SPACE = "fluid"
/// The water can go this far outside its place.
private let _SPILL_PX = 80.0
private let _START_PX = 6.0

/// The content of a button stays on its drop.
private struct DropHolder<Content: View>: View {
    let stage: FluidStage
    let id: AnyHashable
    let content: Content
    @Environment(\.design) private var design

    var body: some View {
        let drop = stage.drops.first { $0.id == id }
        let growth = drop.map { min(1, $0.width.position / max(1, $0.home.width)) } ?? 0
        content
            .highPriorityGesture(_pull)
            .scaleEffect(growth)
            .opacity(max(0, growth * 2.5 - 1.5))
            .offset(drop.map { CGSize(width: $0.x.position - $0.home.midX, height: $0.y.position - $0.home.midY) } ?? .zero)
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(_SPACE)) } action: { stage.place(id, at: $0) }
            .onPreferenceChange(DropTint.self) { tint in Task { @MainActor in stage.paint(id, with: tint) } }
            .onDisappear { stage.release(id) }
    }

    /// A pull that ends on a button does not press that button.
    private var _pull: some Gesture {
        DragGesture(minimumDistance: _START_PX, coordinateSpace: .named(_SPACE))
            .onChanged { stage.pull(id, by: $0.translation, design: design) }
            .onEnded { _ in stage.pull(id, by: .zero, design: design) }
    }
}

/// The glass of the water, and the light in it.
private struct WaterBody: View {
    let drops: [Drop]
    let rings: [Ring]
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let shown = drops.map(_shift)
        if !shown.isEmpty {
            Rectangle()
                .fill(.white)
                .colorEffect(_make_shader(shown))
                .glassEffect(.clear, in: WaterOutline(shown, neck: design[.FLUID_NECK]))
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        }
    }

    /// The water has a border around it, so its places are not the places of the buttons.
    private func _shift(_ drop: Drop) -> Drop {
        var drop = drop
        drop.shift(CGSize(width: _SPILL_PX, height: _SPILL_PX))
        return drop
    }

    private func _make_shader(_ drops: [Drop]) -> Shader {
        SHADERS.fluid_light(
            .floatArray(_numbers),
            .floatArray(drops.flatMap(_list_numbers)),
            .colorArray(drops.map { design[$0.tint][theme].color }),
            .floatArray(rings.isEmpty ? [0] : rings.flatMap { [Float($0.place.x + _SPILL_PX), Float($0.place.y + _SPILL_PX), Float($0.age_s)] }),
            .colorArray(_LIGHT_COLORS.map { design[$0][theme].color } + [_GLINT, design[.LIGHT_SUN][theme].color]))
    }

    private var _numbers: [Float] {
        let numbers = _NUMBERS.map { Float(design[$0]) }
        return numbers + [Float(design[EDGE_STRENGTH.pick(theme)]), theme == .dark ? Float(GLASS_SHADE) : 0]
    }

    private func _list_numbers(_ drop: Drop) -> [Float] {
        let box = [drop.middle.x, drop.middle.y, max(1, drop.width.position / 2), max(1, drop.height.position / 2)]
        let waves = drop.waves.flatMap { [$0.cosine.position, $0.sine.position] }
        return (box + waves).map { Float($0) }
    }
}

private let _NUMBERS: [NumberToken] = [.FLUID_NECK, .FLUID_MIX, .FLUID_BEVEL, .FLUID_RIPPLE_HEIGHT, .FLUID_RIPPLE_SPEED, .FLUID_RIPPLE_WIDTH]
private let _LIGHT_COLORS: [ColorToken] = [.LIGHT_PEACH, .LIGHT_ROSE, .LIGHT_SKY, .LIGHT_AQUA]
private let _GLINT = Rgba(255, 253, 248, 0.95).color
