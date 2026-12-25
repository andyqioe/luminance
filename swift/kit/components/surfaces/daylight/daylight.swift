import SwiftUI

/// A painted wall behind an app. The graphics processor sends sunlight through moving water to that wall.
///
/// ```swift
/// ContentView()
///     .background { Daylight() }
/// ```
///
/// The theme decides the time of the day: light is day, and dark is dusk. A touch makes a ring on the water.
/// The water stands when a person asks for less motion or saves power.
public struct Daylight: View {
    private let is_still: Bool
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var has_less_motion
    @State private var saves_power = ProcessInfo.processInfo.isLowPowerModeEnabled

    /// - Parameter is_still: Makes one picture, and a new one only after a change of the size or of the design.
    public init(is_still: Bool = false) {
        self.is_still = is_still
    }

    public var body: some View {
        WallSurface(scene: WallScene(design: design, theme: theme), is_moving: _is_moving)
            .background { FirstLight() }
            .ignoresSafeArea()
            .accessibilityHidden(true)
            .onReceive(NotificationCenter.default.publisher(for: .NSProcessInfoPowerStateDidChange).receive(on: RunLoop.main)) { _ in
                saves_power = ProcessInfo.processInfo.isLowPowerModeEnabled
            }
    }

    private var _is_moving: Bool {
        let must_rest = is_still || has_less_motion || saves_power
        let has_waves = design[.DAYLIGHT_FLOW] * design[.DAYLIGHT_PACE] > 0
        return phase != .background && has_waves && !must_rest
    }
}

/// This shows until the first picture is ready.
private struct FirstLight: View {
    var body: some View {
        Rectangle().fill(.token(.LIGHT_SKY))
    }
}

#if canImport(UIKit)
private struct WallSurface: UIViewRepresentable {
    let scene: WallScene
    let is_moving: Bool

    func makeCoordinator() -> WallStage { WallStage() }
    func makeUIView(context: Context) -> WallView { context.coordinator.view }

    func updateUIView(_ view: WallView, context: Context) {
        context.coordinator.show(scene, is_moving: is_moving)
    }
}
#else
private struct WallSurface: NSViewRepresentable {
    let scene: WallScene
    let is_moving: Bool

    func makeCoordinator() -> WallStage { WallStage() }
    func makeNSView(context: Context) -> WallView { context.coordinator.view }

    func updateNSView(_ view: WallView, context: Context) {
        context.coordinator.show(scene, is_moving: is_moving)
    }
}
#endif
