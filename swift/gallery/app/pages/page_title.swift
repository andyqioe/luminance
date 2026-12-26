import SwiftUI

/// The title of a page, on one line. The system draws the title of a navigation bar in black or in white, and this one has the soft grey of Luminance.
struct PageTitle: View {
    private let title: String

    init(_ title: String) {
        self.title = title
    }

    var body: some View {
        Text(title)
            .set_type(.TITLE_PAGE)
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .accessibilityAddTraits(.isHeader)
    }
}
