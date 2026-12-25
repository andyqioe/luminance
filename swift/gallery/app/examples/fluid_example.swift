import SwiftUI
import luminance

struct FluidExample: View {
    var body: some View {
        VStack(spacing: 40) {
            SplitDrop()
            Fluid {
                Button("Like", systemImage: "heart") {}.labelStyle(.iconOnly).buttonStyle(.luminance(.GLASS, is_round: true))
                Button("Pull me") {}.buttonStyle(.luminance(.FILLED))
                Button("Add", systemImage: "plus") {}.labelStyle(.iconOnly).buttonStyle(.luminance(.GLASS, is_round: true))
            }
        }
    }
}

private struct SplitDrop: View {
    @AppStorage("fluid_is_open") private var is_open = false

    var body: some View {
        Fluid {
            Button(is_open ? "Close" : "Share", systemImage: is_open ? "xmark" : "square.and.arrow.up") { is_open.toggle() }
                .labelStyle(.titleAndIcon)
                .buttonStyle(.luminance)
            if is_open {
                Button("Message", systemImage: "message") {}
                Button("Mail", systemImage: "envelope") {}
                Button("Copy link", systemImage: "link") {}
            }
        }
        .labelStyle(.iconOnly)
        .buttonStyle(.luminance(.GLASS, is_round: true))
    }
}

#Preview {
    FluidExample().padding(40).background { Daylight() }.use_luminance()
}
