/// One of the values that a person can select.
public struct Choice<Value: Hashable>: Identifiable {
    public let value: Value
    public let label: String
    public let is_enabled: Bool

    public init(_ value: Value, _ label: String, is_enabled: Bool = true) {
        self.value = value
        self.label = label
        self.is_enabled = is_enabled
    }

    public var id: Value { value }
}

extension Choice: Sendable where Value: Sendable {}
