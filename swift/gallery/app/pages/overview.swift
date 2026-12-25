import SwiftUI
import luminance

struct OverviewPage: View {
    @Environment(\.design) private var design

    var body: some View {
        ScrollView {
            VStack(spacing: 36) {
                VStack(spacing: design[.SPACE_2]) {
                    Text("Luminance").font(.system(size: 56, weight: .semibold)).tracking(-1.5)
                    Text("Glass controls on a painted wall, in the last sun.").set_type(.TITLE_WINDOW).multilineTextAlignment(.center)
                }
                .padding(.top, 48)
                ButtonExample()
                FluidExample()
                SunCard()
                AuraExample()
                Text("Touch the wall. The water makes rings.").set_type(.CONTROL).foregroundStyle(.token(.LG_MUTED))
            }
            .padding(design[.SPACE_4])
            .frame(maxWidth: 520)
            .frame(maxWidth: .infinity)
        }
        .show_wall()
    }
}

private struct SunCard: View {
    @State private var follows_sun = true
    @State private var warmth = 0.6
    @Environment(\.design) private var design

    var body: some View {
        VStack(alignment: .leading, spacing: design[.SPACE_4]) {
            Toggle("Follow the sun", isOn: $follows_sun)
            Text("Warmth")
            Slider(value: $warmth) { Text("Warmth") }.labelsHidden()
            ProgressView(value: 0.4) { EmptyView() }
        }
        .padding(design[.SPACE_5])
        .add_glass()
    }
}
