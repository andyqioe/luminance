import SwiftUI
import luminance

/// Shows the kit on an iPhone, an iPad and a Mac.
@main
struct GalleryApp: App {
    @State private var workshop = Workshop()

    var body: some Scene {
        WindowGroup {
            GalleryView()
                .background { Daylight() }
                .use_luminance(workshop.design)
                .environment(workshop)
                .preferredColorScheme(workshop.theme.scheme)
        }
        #if os(macOS)
        .defaultSize(width: 1180, height: 820)
        #endif
    }
}

enum Page: String {
    case OVERVIEW, COMPONENTS, TOKENS, STUDIO
}

private struct GalleryView: View {
    @AppStorage("page") private var page = Page.OVERVIEW

    var body: some View {
        TabView(selection: $page) {
            Tab("Overview", systemImage: "sun.horizon", value: .OVERVIEW) { OverviewPage() }
            Tab("Components", systemImage: "square.grid.2x2", value: .COMPONENTS) { ComponentsPage() }
            Tab("Tokens", systemImage: "number", value: .TOKENS) { TokensPage() }
            Tab("Studio", systemImage: "slider.horizontal.3", value: .STUDIO) { StudioPage() }
        }
        .tabViewStyle(.sidebarAdaptable)
        // Each page has a title of its own.
        .toolbar(removing: .title)
    }
}
