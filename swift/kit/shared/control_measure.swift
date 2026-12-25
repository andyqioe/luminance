import SwiftUI

/// The height, the padding and the type of a control for each size of the system.
struct ControlMeasure {
    let height: NumberToken
    let padding: Double
    let type: TypeToken

    /// A finger needs more room than a pointer, so the usual size on a phone is one step larger than on a Mac.
    init(_ size: ControlSize) {
        switch size {
        case .mini: self = ._SMALL
        case .small: self = _HAS_FINGER ? ._MEDIUM : ._SMALL
        case .regular: self = _HAS_FINGER ? ._LARGE : ._MEDIUM
        default: self = ._LARGE
        }
    }

    private init(height: NumberToken, padding: Double, type: TypeToken) {
        self.height = height
        self.padding = padding
        self.type = type
    }

    private static let _SMALL = ControlMeasure(height: .CONTROL_SMALL, padding: 12, type: .CONTROL)
    private static let _MEDIUM = ControlMeasure(height: .CONTROL_MEDIUM, padding: 14, type: .CONTROL)
    private static let _LARGE = ControlMeasure(height: .CONTROL_LARGE, padding: 16, type: .CONTROL_LARGE)
}

#if os(macOS)
private let _HAS_FINGER = false
#else
private let _HAS_FINGER = true
#endif
