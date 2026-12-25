import SwiftUI
import luminance

struct DaylightExample: View {
    @Environment(Workshop.self) private var workshop

    var body: some View {
        @Bindable var workshop = workshop
        SegmentedControl("Look", selection: $workshop.look, choices: Look.choices)
    }
}

struct GlassExample: View {
    @Environment(\.design) private var design

    var body: some View {
        HStack(spacing: design[.SPACE_3]) {
            Text("Regular").padding(design[.SPACE_5]).add_glass()
            Text("Clear").bold().padding(design[.SPACE_5]).add_glass(.CLEAR)
            Text("Press me").padding(design[.SPACE_5]).add_glass(is_interactive: true)
        }
    }
}
