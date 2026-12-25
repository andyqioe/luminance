import Observation
import SwiftUI
import luminance

/// The design that the gallery shows, with the changes of the person. It stays for the next time.
@MainActor
@Observable
final class Workshop {
    var theme: ThemeChoice { didSet { _keep(theme.rawValue, as: .THEME) } }
    var look: Look { didSet { design = look.design } }
    var design: Design { didSet { _keep_design() } }
    @ObservationIgnored private var saving: Task<Void, Never>?

    init() {
        let look = Look(rawValue: Key.LOOK.text) ?? .SUNSET
        self.look = look
        theme = ThemeChoice(rawValue: Key.THEME.text) ?? .SYSTEM
        design = Key.STYLES.text.isEmpty ? look.design : Design.SUNSET.apply_styles(Key.STYLES.text)
    }

    var has_changes: Bool { design != look.design }

    func reset() {
        design = look.design
    }

    /// Takes the stylesheet of another studio, such as the one of the web version.
    func paste(_ styles: String) {
        design = Design.SUNSET.apply_styles(styles)
    }

    /// A slider gives many designs each second, so only the last one is saved.
    private func _keep_design() {
        saving?.cancel()
        saving = Task {
            try? await Task.sleep(for: .seconds(1))
            if Task.isCancelled { return }
            _keep(look.rawValue, as: .LOOK)
            _keep(design.write_styles(), as: .STYLES)
        }
    }

    private func _keep(_ text: String, as key: Key) {
        UserDefaults.standard.set(text, forKey: key.rawValue)
    }
}

private enum Key: String {
    case THEME = "theme"
    case LOOK = "look"
    case STYLES = "styles"

    var text: String { UserDefaults.standard.string(forKey: rawValue) ?? "" }
}

enum ThemeChoice: String, CaseIterable {
    case SYSTEM = "System"
    case LIGHT = "Light"
    case DARK = "Dark"

    var scheme: ColorScheme? {
        switch self {
        case .SYSTEM: nil
        case .LIGHT: .light
        case .DARK: .dark
        }
    }
}

enum Look: String, CaseIterable {
    case SUNSET = "Sunset"
    case PEARL = "Pearl"
    case BLOSSOM = "Blossom"
    case CITRUS = "Citrus"

    var design: Design {
        switch self {
        case .SUNSET: .SUNSET
        case .PEARL: .PEARL
        case .BLOSSOM: .BLOSSOM
        case .CITRUS: .CITRUS
        }
    }
}

extension CaseIterable where Self: Hashable & RawRepresentable, RawValue == String {
    /// All values, for a control that selects one.
    static var choices: [Choice<Self>] { allCases.map { Choice($0, $0.rawValue) } }
}
