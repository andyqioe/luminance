import SwiftUI
import luminance

struct OverviewPage: View {
    @Environment(\.design) private var design

    var body: some View {
        ScrollView {
            VStack(spacing: design[.SPACE_9]) {
                VStack(spacing: design[.SPACE_4]) {
                    PageTitle("Luminance")
                    Text("Glass controls on a painted wall, in the last sun.").set_type(.LEAD).multilineTextAlignment(.center)
                }
                .padding(.top, design[.SPACE_9])
                ButtonExample()
                FluidExample()
                SunCard()
                AuraExample()
                Text("Touch the wall. The water makes rings.").set_type(.DETAIL).foregroundStyle(.token(.WALL_TEXT))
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
        VStack(alignment: .leading, spacing: design[.SPACE_5]) {
            Toggle("Follow the sun", isOn: $follows_sun)
            Text("Warmth")
            Slider(value: $warmth) { Text("Warmth") }.labelsHidden()
            ProgressView(value: 0.4) { EmptyView() }
        }
        .padding(design[.SPACE_7])
        .add_glass()
    }
}
