import SwiftUI
import luminance

struct ProgressExample: View {
    var body: some View {
        Card { ProgressView("Upload", value: 0.4) }
    }
}

struct SpinnerExample: View {
    var body: some View {
        HStack(spacing: 24) {
            ProgressView().controlSize(.small)
            ProgressView()
            ProgressView().controlSize(.large)
        }
        .padding(24)
        .add_glass()
    }
}
