import SwiftUI

/// Calls a function for each picture of the screen, while something moves. It uses nothing at other times.
struct Clock: View {
    let is_running: Bool
    let tick: (Date) -> Void

    var body: some View {
        TimelineView(.animation(paused: !is_running)) { context in
            Color.clear.onChange(of: context.date) { tick(context.date) }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
