import SwiftUI

extension View {
    /// Shows with light around the glass that the app listens or thinks.
    ///
    /// ```swift
    /// Text(prompt)
    ///     .padding()
    ///     .add_glass(.CLEAR, corner: 28)
    ///     .add_aura(.LISTENING, level: microphone.level, corner: 28)
    /// ```
    ///
    /// Use it on the one surface where a person speaks to the app. Keep about 35 pt free around the glass, and always show the state as text too.
    ///
    /// - Parameters:
    ///   - level: The loudness of the voice, from 0 to 1. Give it about 20 times each second while the state is `LISTENING`.
    ///   - corner: The corner of the glass. The light follows it.
    public func add_aura(_ state: AuraState, level: Double = 0, corner: Double) -> some View {
        background { AuraView(state: state, level: level, corner: corner) }
    }

    /// Lets a light go over a text while the app thinks.
    public func add_shimmer(_ is_on: Bool = true) -> some View {
        modifier(Shimmer(is_on: is_on))
    }
}

private struct AuraView: View {
    let state: AuraState
    let level: Double
    let corner: Double
    @State private var stage = AuraStage()
    @State private var size = CGSize.zero
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var has_less_motion

    var body: some View {
        let scene = AuraScene(design: design, theme: theme, size: size, corner: corner)
        Rectangle()
            .fill(.white)
            .colorEffect(SHADERS.aura_glow(.floatArray(stage.glows)), isEnabled: !stage.glows.isEmpty)
            .padding(-stage.margin)
            .opacity(stage.glows.isEmpty ? 0 : 1)
            .background { Clock(is_running: stage.is_moving) { stage.advance(to: $0, scene: scene, has_less_motion: has_less_motion) } }
            .onGeometryChange(for: CGSize.self) { $0.size } action: { size = $0 }
            .onChange(of: state, initial: true) { stage.show(state, level: level) }
            .onChange(of: level) { stage.show(state, level: level) }
            .onChange(of: scene) { stage.wake() }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

private struct Shimmer: ViewModifier {
    let is_on: Bool
    @Environment(\.design) private var design
    @Environment(\.accessibilityReduceMotion) private var has_less_motion

    func body(content: Content) -> some View {
        let is_moving = is_on && !has_less_motion
        content.mask {
            TimelineView(.animation(paused: !is_moving)) { context in
                _make_light(at: is_moving ? _find_share(context.date) : nil)
            }
        }
    }

    private func _find_share(_ date: Date) -> Double {
        let turn_s = design[.AURA_THINK_TIME]
        return date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: turn_s) / turn_s
    }

    /// The bright part goes from before the text to after it.
    private func _make_light(at share: Double?) -> some View {
        let middle = (share ?? 0) * 3 - 1
        let dim = Color.black.opacity(share == nil ? 1 : 0.66)
        return LinearGradient(colors: [dim, .black, dim], startPoint: UnitPoint(x: middle - 0.4, y: 0.4), endPoint: UnitPoint(x: middle + 0.4, y: 0.6))
    }
}
