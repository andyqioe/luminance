import SwiftUI
import luminance

/// A slider or a colour for each token.
struct StudioPage: View {
    @State private var moving = Moving()
    @Environment(\.design) private var design

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: design[.SPACE_5]) {
                StudioHeader()
                ForEach(STUDIO_PARTS) { part in
                    Text(part.name).set_type(.TITLE_CARD).foregroundStyle(.token(.WALL_TEXT))
                    PartCard(part: part)
                }
            }
            .padding(design[.SPACE_4])
            .frame(maxWidth: 520)
            .frame(maxWidth: .infinity)
        }
        .opacity(moving.label == nil ? 1 : 0.02)
        .overlay(alignment: .top) { MovingCaption() }
        .animation(.easeOut(duration: 0.2), value: moving.label)
        .show_wall()
        .environment(moving)
    }
}

/// While a person moves a slider, the page goes away, and only this tells the number.
private struct MovingCaption: View {
    @Environment(Moving.self) private var moving
    @Environment(\.design) private var design

    var body: some View {
        if let label = moving.label {
            HStack(spacing: design[.SPACE_3]) {
                Text(label).foregroundStyle(.token(.LG_MUTED))
                Text(moving.text).monospacedDigit()
            }
            .padding(.horizontal, design[.SPACE_5])
            .frame(height: design[.CONTROL_LARGE])
            .add_glass(corner: 20)
            .padding(design[.SPACE_4])
            .transition(.opacity)
        }
    }
}

private struct StudioHeader: View {
    @Environment(Workshop.self) private var workshop
    @Environment(\.design) private var design

    var body: some View {
        @Bindable var workshop = workshop
        VStack(alignment: .leading, spacing: design[.SPACE_4]) {
            PageTitle("Studio")
            Text("Each number of the design is here. A stylesheet of this studio also works in the web version.").set_type(.LEAD)
            SegmentedControl("Look", selection: $workshop.look, choices: Look.choices)
            SegmentedControl("Theme", selection: $workshop.theme, choices: ThemeChoice.choices)
            HStack(spacing: design[.SPACE_2]) {
                Button("Copy styles") { _copy_text(workshop.design.write_styles()) }.buttonStyle(.luminance(.FILLED))
                Button("Reset") { workshop.reset() }.disabled(!workshop.has_changes)
                Spacer()
                PasteButton(payloadType: String.self) { texts in
                    Task { @MainActor in texts.first.map(workshop.paste) }
                }
                .buttonBorderShape(.capsule)
            }
            .buttonStyle(.luminance)
            .dynamicTypeSize(...DynamicTypeSize.xxxLarge)
        }
    }
}

private struct PartCard: View {
    let part: StudioPart
    @Environment(\.design) private var design

    var body: some View {
        VStack(spacing: design[.SPACE_5]) {
            ForEach(part.groups) { GroupRow(group: $0) }
        }
        .padding(design[.SPACE_7])
        .add_glass()
    }
}

private struct GroupRow: View {
    let group: StudioGroup
    @State private var is_open = false
    @Environment(\.design) private var design

    var body: some View {
        DisclosureGroup(isExpanded: $is_open) {
            VStack(alignment: .leading, spacing: design[.SPACE_4]) {
                Text(group.about).set_type(.DETAIL).foregroundStyle(.token(.LG_MUTED))
                ForEach(group.controls) { StudioRow(control: $0) }
            }
            .padding(.vertical, design[.SPACE_3])
        } label: {
            HStack {
                Text(group.name)
                Spacer()
                Text("\(group.controls.count)").set_type(.CONTROL).foregroundStyle(.token(.LG_MUTED))
            }
        }
        .disclosureGroupStyle(SoftArrow())
    }
}

/// The arrow of the system is black or white. This one is as soft as the text.
private struct SoftArrow: DisclosureGroupStyle {
    func makeBody(configuration: Configuration) -> some View {
        VStack(spacing: 0) {
            Button {
                withAnimation(.smooth(duration: 0.3)) { configuration.isExpanded.toggle() }
            } label: {
                HStack {
                    configuration.label
                    Image(systemName: "chevron.right")
                        .imageScale(.small)
                        .foregroundStyle(.token(.LG_MUTED))
                        .rotationEffect(.degrees(configuration.isExpanded ? 90 : 0))
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityValue(configuration.isExpanded ? "Open" : "Closed")
            if configuration.isExpanded { configuration.content }
        }
    }
}

private func _copy_text(_ text: String) {
    #if os(macOS)
    NSPasteboard.general.clearContents()
    NSPasteboard.general.setString(text, forType: .string)
    #else
    UIPasteboard.general.string = text
    #endif
}
