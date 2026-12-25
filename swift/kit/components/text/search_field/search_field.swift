import SwiftUI

/// Accepts text to search for. Show the results while the person types.
///
/// ```swift
/// SearchField("Search notes", text: $query)
/// ```
///
/// In the toolbar of the system, use `searchable` instead.
public struct SearchField: View {
    private let label: String
    @Binding private var text: String

    /// - Parameter label: Names what the person searches.
    public init(_ label: String, text: Binding<String>) {
        self.label = label
        _text = text
    }

    public var body: some View {
        Input(label, text: $text, icon: "magnifyingglass", is_clearable: true)
            .submitLabel(.search)
    }
}
