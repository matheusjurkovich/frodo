import FrodoCore
import FrodoPlatform
import SwiftUI

struct NotificationContent: View {
    let item: InterceptedNotification

    var body: some View {
        PillStack(spacing: 10) {
            NotificationBadge(provider: item.provider, size: 30, iconSize: 16)
            PillLines(text: PillText(title: "\(item.app) · \(item.title)", detail: item.body), maxWidth: 320)
        }
    }
}

struct PermissionContent: View {
    let session: SessionState
    let request: PendingRequest
    let decide: (PendingRequest, Decision) -> Void

    var body: some View {
        PillStack(spacing: 10) {
            PillCircle(icon: session.provider.rawValue, family: .warn)
            PillLines(text: permissionText(session, request), family: .warn, titleFont: Theme.Font.monoBody(), titleLines: 4, maxWidth: 320)
            TextButton(title: "Negar", kind: .outlineDanger, height: Theme.Size.pillButton) { decide(request, .deny) }
            TextButton(title: "Permitir uma vez", kind: .outlineWarn, height: Theme.Size.pillButton) { decide(request, .allow) }
        }
    }
}

struct DecisionContent: View {
    let decided: DecidedRequest

    var body: some View {
        let allowed = decided.decision == .allow
        let text = decisionText(decided)
        PillStack(spacing: 10) {
            FrodoIcon(name: allowed ? "check" : "close", size: 16, color: allowed ? Theme.ok : Theme.textSecondary)
            Text(text.title).font(Theme.Font.body(.medium)).foregroundStyle(Theme.text).lineLimit(1)
            if let command = text.command { Text(command).font(Theme.Font.mono()).foregroundStyle(Theme.textSecondary).lineLimit(1) }
            if let detail = text.detail { Text(detail).font(Theme.Font.label()).foregroundStyle(Theme.textSecondary).lineLimit(1) }
        }
    }
}

struct FaultContent: View {
    let fault: FaultKind

    var body: some View {
        let colors = Theme.colors(for: fault.family)
        TimelineView(.periodic(from: .now, by: 60)) { context in
            PillStack(spacing: 10) {
                Circle().fill(colors.icon).frame(width: 8, height: 8)
                Text(context.date.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute(.twoDigits)))
                    .font(Theme.Font.body(.medium)).foregroundStyle(Theme.text).monospacedDigit()
                Text(fault.text).font(Theme.Font.body(.medium)).foregroundStyle(colors.text).lineLimit(1)
            }
        }
    }
}

struct GitHubContent: View {
    let pr: ClassifiedPr
    let more: Int

    var body: some View {
        PillStack(spacing: 10) {
            PillCircle(icon: "pr-\(pr.kind.rawValue)", family: pr.kind.family)
            PillLines(text: githubText(pr, more: more), family: pr.kind.family)
            TextButton(title: "Ver", kind: .primary, height: Theme.Size.pillButton) {
                if let url = URL(string: alertURL(pr)) { SystemActions.open(url) }
            }
        }
    }
}

struct WaitingContent: View {
    let services: FrodoServices
    let session: SessionState
    let openTab: (TabId) -> Void

    var body: some View {
        PillStack(spacing: 10) {
            PillCircle(icon: session.provider.rawValue, family: .warn)
            PillLines(text: waitingText(session), family: .warn)
            TextButton(title: "Abrir", kind: .primary, height: Theme.Size.pillButton) {
                if !services.sessions.focus(session.sessionId) { openTab(.claude) }
            }
        }
    }
}

struct MeetingContent: View {
    let services: FrodoServices
    let title: String
    let startsAt: Date
    let openTab: (TabId) -> Void

    var body: some View {
        TimelineView(.periodic(from: .now, by: 15)) { context in
            PillStack(spacing: 10) {
                PillCircle(icon: "calendar", family: .info)
                PillLines(text: PillText(title: title, detail: formatUntil(startsAt, now: context.date)), family: .info, maxWidth: 240)
                TextButton(title: services.calendar.nextMeetingURL == nil ? "Abrir" : "Entrar", kind: .primary, height: Theme.Size.pillButton) {
                    if let url = services.calendar.nextMeetingURL { SystemActions.open(url) } else { openTab(.calendar) }
                }
            }
        }
    }
}

struct VolumeContent: View {
    let percent: Int

    var body: some View {
        PillStack(spacing: 10) {
            FrodoIcon(name: "wave", size: 16, color: Theme.text)
            ProgressBar(fraction: Double(percent) / 100, tint: Theme.accent, height: 6).frame(width: 120)
            Text("\(percent)%").font(Theme.Font.body(.medium)).foregroundStyle(Theme.text).monospacedDigit().frame(width: 40, alignment: .trailing)
        }
    }
}

struct WorkingContent: View {
    let session: SessionState

    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { context in
            PillStack(spacing: 10) {
                PillCircle(
                    icon: session.provider.rawValue, size: Theme.Size.pillCircleWorking, fill: Theme.pillFill(for: session.provider),
                    tint: Theme.color(for: session.provider)
                )
                Text(session.repo).font(Theme.Font.body(.medium)).foregroundStyle(Theme.text)
                Text(ellipsize(session.step, max: 36)).font(Theme.Font.label()).foregroundStyle(Theme.textSecondary).lineLimit(1)
                Text(formatTimer(secondsSince(session.since, now: context.date))).font(Theme.Font.label()).foregroundStyle(Theme.textSecondary).monospacedDigit()
            }
        }
    }
}

struct MediaContent: View {
    let services: FrodoServices
    let track: MediaTrack

    var body: some View {
        PillStack(spacing: 10) {
            PillCircle(icon: "music", size: Theme.Size.pillCircleMedia, fill: Theme.musicFill, tint: .white)
            PillLines(text: PillText(title: track.title, detail: track.artist), maxWidth: 200)
            IconButton(icon: "pause", size: Theme.Size.pillButton) { services.media.playPause() }
        }
    }
}
