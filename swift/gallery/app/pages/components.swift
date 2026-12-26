import SwiftUI
import luminance

/// All components, in the groups of the web version. Each one has a page with its example and its code.
struct ComponentsPage: View {
    /// The component that is open. The app opens it again the next time.
    @AppStorage("component") private var open_name = ""
    @Environment(\.design) private var design

    var body: some View {
        NavigationStack(path: _path) {
            List {
                PageTitle("Components")
                    .padding(.top, design[.SPACE_4])
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                    .listRowSeparator(.hidden)
                ForEach(ComponentGroup.allCases, id: \.self) { group in
                    Section {
                        ForEach(COMPONENTS.filter { $0.group == group }) { ComponentRow(component: $0) }
                    } header: {
                        Text(group.rawValue).set_type(.LABEL).foregroundStyle(.token(.WALL_TEXT))
                    }
                }
            }
            .show_wall()
            .navigationTitle("Components")
            #if os(iOS)
            .toolbar(.hidden, for: .navigationBar)
            #endif
            .navigationDestination(for: String.self) { name in
                if let component = COMPONENTS.first(where: { $0.name == name }) { ComponentPage(component: component) }
            }
        }
    }

    private var _path: Binding<[String]> {
        Binding { open_name.isEmpty ? [] : [open_name] } set: { open_name = $0.last ?? "" }
    }
}

private struct ComponentRow: View {
    let component: Component
    @Environment(\.accessibilityReduceTransparency) private var has_less_glass

    var body: some View {
        NavigationLink(value: component.name) {
            HStack(alignment: .firstTextBaseline) {
                Text(component.name)
                Spacer()
                Text(component.maker.rawValue).set_type(.DETAIL).foregroundStyle(.token(.LG_MUTED))
            }
        }
        .listRowBackground(Rectangle().fill(.token(has_less_glass ? .LG_SURFACE : .LG_GLASS)))
    }
}

private struct ComponentPage: View {
    let component: Component
    @Environment(\.design) private var design

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: design[.SPACE_4]) {
                PageTitle(component.name)
                Text(component.about).set_type(.LEAD)
                component.example()
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 40)
                Text(component.code)
                    .font(.system(size: 12, design: .monospaced))
                    .textSelection(.enabled)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(design[.SPACE_5])
                    .add_glass()
            }
            .padding(design[.SPACE_4])
            .frame(maxWidth: 560)
            .frame(maxWidth: .infinity)
        }
        .show_wall()
        .navigationTitle(component.name)
        .toolbar(removing: .title)
        .toolbarTitleDisplayMode(.inline)
    }
}
