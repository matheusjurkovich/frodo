public enum FaultTone: Sendable {
    case danger
    case warn
}

public enum FaultKind: Sendable, CaseIterable {
    case wifi
    case hook
    case agenda

    public var text: String {
        switch self {
        case .wifi: "Wi-Fi não conectou"
        case .hook: "Hook do Claude ausente"
        case .agenda: "Agenda sem sincronizar"
        }
    }

    public var tone: FaultTone {
        switch self {
        case .wifi: .danger
        case .hook, .agenda: .warn
        }
    }

    public var tab: TabId {
        switch self {
        case .wifi: .general
        case .hook: .claude
        case .agenda: .calendar
        }
    }
}

public struct FaultInputs: Equatable, Sendable {
    public let claudeEnabled: Bool
    public let hookMissing: Bool
    public let wifiFailed: Bool
    public let calendarAttention: Bool

    public init(claudeEnabled: Bool, hookMissing: Bool, wifiFailed: Bool, calendarAttention: Bool) {
        self.claudeEnabled = claudeEnabled
        self.hookMissing = hookMissing
        self.wifiFailed = wifiFailed
        self.calendarAttention = calendarAttention
    }
}

public func pickFault(_ inputs: FaultInputs) -> FaultKind? {
    if inputs.wifiFailed { return .wifi }
    if inputs.claudeEnabled && inputs.hookMissing { return .hook }
    if inputs.calendarAttention { return .agenda }
    return nil
}
