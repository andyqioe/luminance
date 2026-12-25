import SwiftUI

enum ComponentGroup: String, CaseIterable {
    case SURFACES = "Surfaces"
    case ACTIONS = "Actions"
    case CHOICES = "Choices"
    case NUMBERS = "Numbers"
    case TEXT = "Text"
    case OVERLAYS = "Overlays"
    case STATUS = "Status"
}

/// Who draws a component. The kit draws only what the system does not have.
enum Maker: String {
    case KIT = "Kit"
    case SYSTEM = "System"
}

struct Component: Identifiable {
    let name: String
    let group: ComponentGroup
    let maker: Maker
    let about: String
    let code: String
    let example: () -> AnyView

    var id: String { name }

    init(_ name: String, _ group: ComponentGroup, _ maker: Maker, _ about: String, code: String, @ViewBuilder example: @escaping () -> some View) {
        self.name = name
        self.group = group
        self.maker = maker
        self.about = about
        self.code = code
        self.example = { AnyView(example()) }
    }
}

@MainActor let COMPONENTS = [
    Component("Daylight", .SURFACES, .KIT, "Puts a painted wall behind an app, with sunlight on it that comes through moving water. Touch it to make a ring.",
        code: "ContentView()\n    .background { Daylight() }") { DaylightExample() },
    Component("Fluid", .SURFACES, .KIT, "Turns buttons into one body of water. Each button is a drop. Pull one, or press Share.",
        code: "Fluid {\n    Button(\"Share\") { is_open.toggle() }\n    if is_open {\n        Button(\"Mail\") { send_mail() }\n    }\n}\n.buttonStyle(.luminance)") { FluidExample() },
    Component("Glass", .SURFACES, .KIT, "Puts content on a pane of glass, with a tint and with split light at its edge.",
        code: "Text(\"12 photos\")\n    .padding(20)\n    .add_glass()") { GlassExample() },
    Component("Button", .ACTIONS, .KIT, "Starts an action. Use one filled button in a view.",
        code: "Button(\"New note\") { add_note() }\n    .buttonStyle(.luminance(.FILLED))") { ButtonExample() },
    Component("Menu", .ACTIONS, .SYSTEM, "Opens a list of actions from a button.",
        code: "Menu(\"More\", systemImage: \"ellipsis\") {\n    Button(\"Rename\") { rename() }\n}\n.menuStyle(.button)\n.buttonStyle(.luminance)") { MenuExample() },
    Component("Context menu", .ACTIONS, .SYSTEM, "Opens a list of actions where a person holds or right-clicks.",
        code: "NoteCard()\n    .contextMenu {\n        Button(\"Open\") { open() }\n    }") { ContextMenuExample() },
    Component("Checkbox", .CHOICES, .KIT, "Selects one or more options from a list.",
        code: "Toggle(\"Show hidden files\", isOn: $shows_hidden)\n    .toggleStyle(.luminance(.CHECKBOX))") { CheckboxExample() },
    Component("Combobox", .CHOICES, .KIT, "Finds one option in a long list while a person types. The arrow opens the full list.",
        code: "Combobox(\"City\", selection: $city, choices: cities)") { ComboboxExample() },
    Component("Radio group", .CHOICES, .KIT, "Selects one option from a short list, with all options in view.",
        code: "RadioGroup(\"Pages\", selection: $pages, choices: [\n    Choice(.ALL, \"All 12 pages\"),\n    Choice(.CURRENT, \"This page\"),\n])") { RadioExample() },
    Component("Segmented control", .CHOICES, .KIT, "Changes between 2 to 5 views or modes. Pull the thumb, and it becomes a lens.",
        code: "SegmentedControl(\"Range\", selection: $range, choices: [\n    Choice(.DAY, \"Day\"),\n    Choice(.WEEK, \"Week\"),\n])") { SegmentedExample() },
    Component("Select", .CHOICES, .KIT, "Selects one option from a list of the system.",
        code: "Select(\"Appearance\", selection: $appearance, choices: [\n    Choice(.AUTO, \"Automatic\"),\n    Choice(.DARK, \"Dark\"),\n])") { SelectExample() },
    Component("Switch", .CHOICES, .SYSTEM, "Sets one option on or off immediately.",
        code: "Toggle(\"Open at login\", isOn: $opens_at_login)") { SwitchExample() },
    Component("Slider", .NUMBERS, .SYSTEM, "Sets an approximate value in a range.",
        code: "Slider(value: $volume)") { SliderExample() },
    Component("Stepper", .NUMBERS, .SYSTEM, "Changes a small number one step at a time.",
        code: "Stepper(\"Copies\", value: $copy_count, in: 1...99)") { StepperExample() },
    Component("Input", .TEXT, .KIT, "Accepts one line of text.",
        code: "Input(\"Email\", text: $email, icon: \"envelope\", is_clearable: true)") { InputExample() },
    Component("Search field", .TEXT, .KIT, "Accepts text to search for.",
        code: "SearchField(\"Search notes\", text: $query)") { SearchExample() },
    Component("Dialog", .OVERLAYS, .SYSTEM, "Asks one question, and stops the page until the person answers.",
        code: ".alert(\"Delete “Notes”?\", isPresented: $is_asking) {\n    Button(\"Delete\", role: .destructive) { delete() }\n} message: {\n    Text(\"You cannot undo this action.\")\n}") { DialogExample() },
    Component("Sheet", .OVERLAYS, .SYSTEM, "Slides a panel up from the bottom, for a form or for options.",
        code: ".sheet(isPresented: $is_open) {\n    ShareForm()\n        .presentationDetents([.medium])\n}") { SheetExample() },
    Component("Aura", .STATUS, .KIT, "Shows with light around the glass that the app listens or thinks.",
        code: "Text(prompt)\n    .padding()\n    .add_glass(.CLEAR, corner: 28)\n    .add_aura(.LISTENING, level: level, corner: 28)") { AuraExample() },
    Component("Progress", .STATUS, .SYSTEM, "Shows how much of a task is complete.",
        code: "ProgressView(value: 0.4)") { ProgressExample() },
    Component("Spinner", .STATUS, .SYSTEM, "Shows that the app is busy for a short time.",
        code: "ProgressView()") { SpinnerExample() },
]
