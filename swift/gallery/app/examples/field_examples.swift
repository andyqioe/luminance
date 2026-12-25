import SwiftUI
import luminance

struct SliderExample: View {
    @State private var volume = 0.4

    var body: some View {
        Card {
            Slider(value: $volume) { Text("Volume") }
            Slider(value: .constant(0.7)) { Text("Brightness") }.disabled(true)
        }
        .labelsHidden()
    }
}

struct StepperExample: View {
    @State private var copy_count = 1

    var body: some View {
        Card { Stepper("Copies: \(copy_count)", value: $copy_count, in: 1...99) }
    }
}

struct InputExample: View {
    @State private var name = ""
    @State private var email = "ada@example.com"
    @State private var width = "640"

    var body: some View {
        VStack(spacing: 12) {
            Input("Name", text: $name)
            Input("Email", text: $email, icon: "envelope", is_clearable: true)
            Input("Width", text: $width) { Text("px") }
            Input("Serial number", text: .constant("C02XK1")).disabled(true)
            Card { Input("On a card", text: $name) }
        }
    }
}

struct SearchExample: View {
    @State private var query = ""

    var body: some View {
        SearchField("Search notes", text: $query)
    }
}
