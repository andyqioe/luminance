import SwiftUI
import luminance

/// A card for the controls that need a row.
struct Card<Content: View>: View {
    @ViewBuilder let content: Content
    @Environment(\.design) private var design

    var body: some View {
        VStack(alignment: .leading, spacing: design[.SPACE_5]) { content }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(design[.SPACE_7])
            .add_glass()
    }
}

struct CheckboxExample: View {
    @State private var shows_hidden = true
    @State private var shows_endings = false

    var body: some View {
        Card {
            Toggle("Show hidden files", isOn: $shows_hidden)
            Toggle("Show file extensions", isOn: $shows_endings)
            Toggle("Apply to all folders", sources: [$shows_hidden, $shows_endings], isOn: \.self)
        }
        .toggleStyle(.luminance(.CHECKBOX))
    }
}

struct ComboboxExample: View {
    @State private var city: String?

    var body: some View {
        Combobox("City", selection: $city, choices: ["Kyoto", "Lagos", "Lima", "Lisbon", "Oslo", "Paris", "Quito"].map { Choice($0, $0) })
            .padding(.bottom, 290)
    }
}

private enum PageRange {
    case ALL, CURRENT, SELECTION
}

struct RadioExample: View {
    @State private var pages = PageRange.ALL

    var body: some View {
        Card {
            RadioGroup("Pages", selection: $pages, choices: [
                Choice(.ALL, "All 12 pages"),
                Choice(.CURRENT, "This page"),
                Choice(.SELECTION, "Selection", is_enabled: false),
            ])
        }
    }
}

private enum Span: String, CaseIterable {
    case DAY = "Day"
    case WEEK = "Week"
    case MONTH = "Month"
}

struct SegmentedExample: View {
    @State private var span = Span.WEEK

    var body: some View {
        VStack(spacing: 24) {
            SegmentedControl("Range", selection: $span, choices: Span.choices)
            Card { SegmentedControl("Range", selection: $span, choices: Span.choices) }
        }
    }
}

struct SelectExample: View {
    @State private var theme = ThemeChoice.SYSTEM

    var body: some View {
        Select("Appearance", selection: $theme, choices: ThemeChoice.choices)
    }
}

struct SwitchExample: View {
    @State private var opens_at_login = true
    @State private var sends_notes = false

    var body: some View {
        Card {
            Toggle("Open at login", isOn: $opens_at_login)
            Toggle("Send notifications", isOn: $sends_notes)
            Toggle("Sync with iCloud", isOn: .constant(false)).disabled(true)
        }
    }
}
