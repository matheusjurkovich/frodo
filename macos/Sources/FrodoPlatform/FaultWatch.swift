import CoreWLAN
import FrodoCore
import Network

@MainActor
public final class FaultWatch: FaultsSource, Destroyable {
    public let changed = Event<Void>()

    private let settings: FrodoSettings
    private let sessions: ClaudeSessions
    private let calendar: CalendarService
    private let github: GitHubService
    private let monitor = NWPathMonitor()
    private let disposables = Disposables()
    private var offline = false

    public init(settings: FrodoSettings, sessions: ClaudeSessions, calendar: CalendarService, github: GitHubService) {
        self.settings = settings
        self.sessions = sessions
        self.calendar = calendar
        self.github = github
        disposables.add(github.changed.on { [weak self] _ in self?.changed.emit() })
        disposables.add(sessions.changed.on { [weak self] _ in self?.changed.emit() })
        disposables.add(calendar.changed.on { [weak self] _ in self?.changed.emit() })
        disposables.add(settings.onChanged(["disabled-ai"]) { [weak self] in self?.changed.emit() })
        monitor.pathUpdateHandler = { [weak self] path in
            let offline = path.status != .satisfied
            MainActor.assumeIsolated { self?.setOffline(offline) }
        }
        monitor.start(queue: .main)
    }

    public var faultInputs: FaultInputs {
        FaultInputs(
            githubBadToken: github.badToken,
            claudeEnabled: settings.providerEnabled(.claude),
            hookMissing: !sessions.hooksInstalled(),
            wifiFailed: offline && CWWiFiClient.shared().interface()?.powerOn() == true,
            calendarAttention: calendar.access == .denied
        )
    }

    public func destroy() {
        monitor.cancel()
        disposables.dispose()
        changed.clearListeners()
    }

    private func setOffline(_ offline: Bool) {
        guard offline != self.offline else { return }
        self.offline = offline
        changed.emit()
    }
}
