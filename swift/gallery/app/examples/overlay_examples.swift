import SwiftUI
import luminance

struct DialogExample: View {
    @State private var is_asking = false

    var body: some View {
        Button("Delete…", role: .destructive) { is_asking = true }
            .buttonStyle(.luminance)
            .alert("Delete “Notes”?", isPresented: $is_asking) {
                Button("Delete", role: .destructive) {}
            } message: {
                Text("You cannot undo this action.")
            }
    }
}

struct SheetExample: View {
    @State private var is_open = false

    var body: some View {
        Button("Share…") { is_open = true }
            .buttonStyle(.luminance)
            .sheet(isPresented: $is_open) { ShareForm() }
    }
}

private struct ShareForm: View {
    @State private var allows_comments = true
    @State private var allows_downloads = false
    @Environment(\.dismiss) private var dismiss
    @Environment(\.design) private var design

    var body: some View {
        VStack(alignment: .leading, spacing: design[.SPACE_4]) {
            HStack {
                Text("Share album").set_type(.TITLE_SHEET)
                Spacer()
                Button("Done") { dismiss() }.buttonStyle(.luminance(.FILLED))
            }
            Toggle("Allow comments", isOn: $allows_comments)
            Toggle("Allow downloads", isOn: $allows_downloads)
            Spacer()
        }
        .padding(design[.SPACE_5])
        .presentationDetents([.medium])
    }
}
