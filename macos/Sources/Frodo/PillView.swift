import FrodoCore
import SwiftUI

private struct PillVerticalKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    var pillVertical: Bool {
        get { self[PillVerticalKey.self] }
        set { self[PillVerticalKey.self] = newValue }
    }
}

struct PillStack<Content: View>: View {
    @Environment(\.pillVertical) private var vertical
    let spacing: CGFloat
    let content: Content

    init(spacing: CGFloat = 10, @ViewBuilder content: () -> Content) {
        self.spacing = spacing
        self.content = content()
    }

    var body: some View {
        let layout = vertical ? AnyLayout(VStackLayout(alignment: .center, spacing: 10)) : AnyLayout(HStackLayout(spacing: spacing))
        layout { content }
    }
}

struct PillCircle: View {
    let icon: String
    var size: CGFloat = Theme.Size.pillCircle
    let fill: Color
    let tint: Color

    var body: some View {
        FrodoIcon(name: icon, size: 16, color: tint)
            .frame(width: size, height: size)
            .background(Circle().fill(fill))
    }
}

extension PillCircle {
    init(icon: String, family: StateFamily) {
        let colors = Theme.colors(for: family)
        self.init(icon: icon, fill: colors.fill, tint: colors.icon)
    }
}

struct PillLines: View {
    @Environment(\.pillVertical) private var vertical
    let text: PillText
    var family: StateFamily?
    var titleFont = Theme.Font.body(.medium)
    var titleLines = 1
    var maxWidth = CGFloat.infinity

    var body: some View {
        CappedWidth(limit: maxWidth) {
            VStack(alignment: vertical ? .center : .leading, spacing: 2) {
                Text(text.title).font(titleFont).foregroundStyle(Theme.text).lineLimit(titleLines).multilineTextAlignment(vertical ? .center : .leading)
                Text(text.detail).font(Theme.Font.label()).foregroundStyle(family.map { Theme.colors(for: $0).text } ?? Theme.textSecondary).lineLimit(1)
            }
        }
    }
}

struct PillContent: View {
    let services: FrodoServices
    let activity: PillActivity?
    var peek: PeekState?
    var vertical = false
    var openTab: (TabId) -> Void = { _ in }
    var decide: (PendingRequest, Decision) -> Void = { _, _ in }

    private var hasAction: Bool { peek == nil && activity?.hasAction == true }
    private var leadsRound: Bool { peek == nil && activity?.leadsRound == true }

    var body: some View {
        Group {
            if let peek {
                PeekContent(peek: peek)
            } else {
                activityContent
            }
        }
        .fixedSize()
        .padding(.leading, vertical ? 12 : (leadsRound ? Theme.Size.pillRoundInset : 16))
        .padding(.trailing, vertical ? 12 : (hasAction ? Theme.Size.pillRoundInset : 16))
        .padding(.vertical, vertical ? 16 : (hasAction ? Theme.Size.pillRoundInset : 0))
        .frame(minHeight: vertical ? nil : (hasAction ? Theme.Size.pillActionHeight : Theme.Size.pillHeight))
        .fixedSize(horizontal: false, vertical: true)
        .environment(\.pillVertical, vertical)
    }

    @ViewBuilder
    private var activityContent: some View {
        switch activity {
        case .none:
            IdleContent(services: services)
        case let .notification(item)?:
            NotificationContent(item: item)
        case let .claudePermission(session, request)?:
            PermissionContent(session: session, request: request, decide: decide)
        case let .claudeWaiting(session)?:
            WaitingContent(services: services, session: session, openTab: openTab)
        case let .decision(decided)?:
            DecisionContent(decided: decided)
        case let .fault(fault)?:
            FaultContent(fault: fault)
        case let .github(pr, more)?:
            GitHubContent(pr: pr, more: more)
        case let .meeting(title, startsAt)?:
            MeetingContent(services: services, title: title, startsAt: startsAt, openTab: openTab)
        case let .volume(percent)?:
            VolumeContent(percent: percent)
        case let .claudeWorking(session)?:
            WorkingContent(session: session)
        case let .media(track)?:
            MediaContent(services: services, track: track)
        case .recording?:
            EmptyView()
        }
    }
}

struct PeekContent: View {
    let peek: PeekState
    @State private var remaining = 1.0

    var body: some View {
        VStack(spacing: 4) {
            Text(peek.startedAt.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits)))
                .font(Theme.Font.body(.medium)).foregroundStyle(Theme.text).monospacedDigit()
            Capsule().fill(Theme.accent).frame(height: 2).scaleEffect(x: remaining, anchor: .leading)
        }
        .onAppear { withAnimation(Motion.peekCountdown(seconds: peek.seconds)) { remaining = 0 } }
    }
}
