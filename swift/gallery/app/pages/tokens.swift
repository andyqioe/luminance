import SwiftUI
import luminance

/// The tokens, with the values of the design that the gallery shows.
struct TokensPage: View {
    @Environment(\.design) private var design

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: design[.SPACE_5]) {
                PageTitle("Tokens")
                Text("The names are the same as in the web version.").set_type(.LEAD)
                TokenCard(title: "Colours") { ForEach(ColorToken.allCases, id: \.self) { ColorTokenRow(token: $0) } }
                TokenCard(title: "Type") { ForEach(TypeToken.allCases, id: \.self) { TypeTokenRow(token: $0) } }
                TokenCard(title: "Numbers") { ForEach(NumberToken.allCases, id: \.self) { NumberTokenRow(token: $0) } }
            }
            .padding(design[.SPACE_4])
            .frame(maxWidth: 520)
            .frame(maxWidth: .infinity)
        }
        .show_wall()
    }
}

private struct TokenCard<Rows: View>: View {
    let title: String
    @ViewBuilder let rows: Rows
    @Environment(\.design) private var design

    var body: some View {
        VStack(alignment: .leading, spacing: design[.SPACE_4]) {
            Text(title).set_type(.TITLE_CARD)
            rows
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(design[.SPACE_7])
        .add_glass()
    }
}

private struct ColorTokenRow: View {
    let token: ColorToken
    @Environment(\.design) private var design

    var body: some View {
        HStack(spacing: design[.SPACE_3]) {
            Circle().fill(design[token].light.color).frame(width: 24)
            Circle().fill(design[token].dark.color).frame(width: 24)
            Text(token.rawValue).set_type(.CONTROL)
        }
    }
}

private struct TypeTokenRow: View {
    let token: TypeToken
    @Environment(\.design) private var design

    var body: some View {
        let style = design[token]
        VStack(alignment: .leading, spacing: 0) {
            Text(token.rawValue).set_type(token)
            Text("\(style.size.formatted()) / \(style.line_height.formatted()), weight \(style.weight.formatted())").set_type(.DETAIL).foregroundStyle(.token(.LG_MUTED))
        }
    }
}

private struct NumberTokenRow: View {
    let token: NumberToken
    @Environment(\.design) private var design

    var body: some View {
        HStack {
            Text(token.rawValue)
            Spacer()
            Text(design[token].formatted()).foregroundStyle(.token(.LG_MUTED)).monospacedDigit()
        }
        .set_type(.CONTROL)
    }
}
