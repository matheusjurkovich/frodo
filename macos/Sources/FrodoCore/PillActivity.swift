import Foundation

public enum StateFamily: CaseIterable, Sendable {
    case danger
    case warn
    case info
    case ok
}

public enum PillActivity: Equatable, Sendable, ActivityKinded {
    case recording(startedAt: Date)
    case claudePermission(session: SessionState, request: PendingRequest)
    case claudeWaiting(session: SessionState)
    case decision(DecidedRequest)
    case fault(FaultKind)
    case meeting(title: String, startsAt: Date)
    case notification(InterceptedNotification)
    case github(pr: ClassifiedPr, more: Int)
    case volume(percent: Int)
    case claudeWorking(session: SessionState)
    case media(MediaTrack)

    public var clickTab: TabId? {
        switch self {
        case .notification: .notifications
        case .claudeWorking, .claudeWaiting, .decision: .claude
        case let .fault(fault): fault.tab
        default: nil
        }
    }

    public var hasAction: Bool {
        switch self {
        case .recording, .claudePermission, .claudeWaiting, .meeting, .media, .github: true
        case .notification, .volume, .claudeWorking, .decision, .fault: false
        }
    }

    public var leadsRound: Bool {
        switch self {
        case .claudePermission, .claudeWaiting, .meeting, .github, .claudeWorking, .media: true
        case .recording, .decision, .fault, .notification, .volume: false
        }
    }

    public var family: StateFamily? {
        switch self {
        case .recording: .danger
        case .claudePermission, .claudeWaiting: .warn
        case let .decision(decided): decided.decision == .allow ? .ok : nil
        case let .fault(fault): fault.family
        case let .github(pr, _): pr.kind.family
        case .meeting: .info
        case .notification, .volume, .claudeWorking, .media: nil
        }
    }

    public var kind: ActivityKind {
        switch self {
        case .recording: .recording
        case .claudePermission: .claudePermission
        case .claudeWaiting: .claudeWaiting
        case .decision: .decision
        case .fault: .fault
        case .meeting: .meeting
        case .notification: .notification
        case .github: .github
        case .volume: .volume
        case .claudeWorking: .claudeWorking
        case .media: .media
        }
    }
}

public func sameSubject(_ first: PillActivity?, _ second: PillActivity?) -> Bool {
    switch (first, second) {
    case (nil, nil):
        true
    case let (first?, second?):
        sameSubject(first, second)
    default:
        false
    }
}

private func sameSubject(_ first: PillActivity, _ second: PillActivity) -> Bool {
    switch (first, second) {
    case (.recording, .recording), (.volume, .volume):
        true
    case let (.claudeWaiting(a), .claudeWaiting(b)), let (.claudeWorking(a), .claudeWorking(b)):
        a.sessionId == b.sessionId
    case let (.claudePermission(a, requestA), .claudePermission(b, requestB)):
        a.sessionId == b.sessionId && requestA.key == requestB.key
    case let (.decision(a), .decision(b)):
        a.request.key == b.request.key
    case let (.fault(a), .fault(b)):
        a == b
    case let (.github(a, _), .github(b, _)):
        a.pr.key == b.pr.key && a.kind == b.kind
    case let (.meeting(titleA, startsA), .meeting(titleB, startsB)):
        titleA == titleB && startsA == startsB
    case let (.notification(a), .notification(b)):
        a.id == b.id
    case let (.media(a), .media(b)):
        a.title == b.title && a.artist == b.artist && a.app == b.app
    default:
        false
    }
}
