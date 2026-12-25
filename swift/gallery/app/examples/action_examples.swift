import SwiftUI
import luminance

struct MenuExample: View {
    var body: some View {
        Menu {
            Button("Rename", systemImage: "pencil") {}
            Button("Duplicate", systemImage: "plus.square.on.square") {}
            Divider()
            Button("Delete", systemImage: "trash", role: .destructive) {}
        } label: {
            Label("More", systemImage: "ellipsis").labelStyle(.iconOnly)
        }
        .menuStyle(.button)
        .buttonStyle(.luminance(.GLASS, is_round: true))
    }
}

struct ContextMenuExample: View {
    var body: some View {
        Text("Hold this card")
            .padding(40)
            .add_glass()
            .contextMenu {
                Button("Open") {}
                Button("Rename") {}
                Divider()
                Button("Move to Trash", role: .destructive) {}
            }
    }
}
