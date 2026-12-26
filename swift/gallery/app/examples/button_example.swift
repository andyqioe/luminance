import SwiftUI
import luminance

struct ButtonExample: View {
    @Environment(\.design) private var design

    var body: some View {
        VStack(spacing: design[.SPACE_4]) {
            HStack(spacing: design[.SPACE_3]) {
                Button("Continue") {}.buttonStyle(.luminance(.FILLED))
                Button("Cancel") {}
                Button("Delete", role: .destructive) {}
                Button("Add", systemImage: "plus") {}.labelStyle(.iconOnly).buttonStyle(.luminance(.GLASS, is_round: true))
            }
            HStack(spacing: design[.SPACE_3]) {
                Button("New note", systemImage: "plus") {}
                Button("Saving") {}.buttonStyle(.luminance(.FILLED, is_loading: true))
                Button("Off") {}.disabled(true)
            }
            HStack(spacing: design[.SPACE_3]) {
                Button("Mini") {}.controlSize(.mini)
                Button("Small") {}.controlSize(.small)
                Button("Regular") {}
            }
        }
        .buttonStyle(.luminance)
    }
}

#Preview {
    ButtonExample().padding(40).background { Daylight() }.use_luminance()
}
