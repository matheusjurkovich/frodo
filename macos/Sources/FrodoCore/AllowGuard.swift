import Foundation

private let guardSeconds: TimeInterval = 0.6

public struct AllowGuard: Sendable {
    private var current: String?
    private var movedAt = -TimeInterval.infinity

    public init() {}

    public mutating func place(_ next: String?, at moment: TimeInterval) {
        guard next != current else { return }
        current = next
        movedAt = moment
    }

    public func blocked(at moment: TimeInterval) -> Bool {
        moment - movedAt < guardSeconds
    }
}

public func requestPlace(_ activity: PillActivity?, isOpen: Bool, presence: PillPresence, peeking: Bool, position: IslandPosition) -> String? {
    guard !isOpen, !peeking, presence == .pill, case let .claudePermission(_, request)? = activity else { return nil }
    return "\(request.key)|\(position.rawValue)"
}
