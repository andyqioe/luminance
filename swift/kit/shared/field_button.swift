import SwiftUI

/// A small button in a field. A finger can also press the space around its icon.
struct FieldButton: View {
    let label: String
    let icon: String
    let press: () -> Void

    var body: some View {
        Button(action: press) {
            Image(systemName: icon).padding(_SPACE_AROUND).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
        .padding(-_SPACE_AROUND)
    }
}

private let _SPACE_AROUND = 10.0
