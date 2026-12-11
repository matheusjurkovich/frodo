import Foundation
import Testing

@testable import FrodoCore
@testable import FrodoPlatform

@MainActor
private final class StillScheduler: Scheduler {
    func schedule(after interval: TimeInterval, repeating: Bool, action: @escaping @MainActor () -> Void) -> Unsubscribe {
        {}
    }
}

private final class GitHubStub: @unchecked Sendable {
    private let lock = NSLock()
    private var response = HTTPResponse(status: 200, body: "")
    private var count = 0

    var calls: Int {
        lock.withLock { count }
    }

    func respond(_ status: Int, _ body: String = "") {
        lock.withLock { response = HTTPResponse(status: status, body: body) }
    }

    func post() -> HTTPResponse {
        lock.withLock {
            count += 1
            return response
        }
    }
}

private func page(mergeable: String, rollup: String) -> String {
    #"{"data":{"viewer":{"login":"eu"},"search":{"pageInfo":{"hasNextPage":false},"nodes":[{"number":7,"url":"https://github.com/eu/frodo/pull/7","repository":{"nameWithOwner":"eu/frodo"},"mergeable":"\#(mergeable)","commits":{"nodes":[{"commit":{"statusCheckRollup":{"state":"\#(rollup)"}}}]}}]}}}"#
}

@MainActor
private func waitUntil(_ condition: () -> Bool) async {
    for _ in 0 ..< 300 where !condition() {
        try? await Task.sleep(for: .milliseconds(10))
    }
}

@MainActor
@Suite("GitHubService")
struct GitHubServiceTests {
    private func makeService(_ stub: GitHubStub) -> GitHubService {
        let suite = "frodo-github-\(UUID().uuidString)"
        let defaults = UserDefaults(suiteName: suite) ?? .standard
        defaults.removePersistentDomain(forName: suite)
        defaults.set(true, forKey: "github-enabled")
        return GitHubService(
            settings: FrodoSettings(defaults: defaults), scheduler: StillScheduler(), post: { _, _ in stub.post() }, token: { "t" }
        )
    }

    @Test("a primeira leitura só guarda; PR que muda de tipo alerta")
    func alertsWhenKindChanges() async {
        let stub = GitHubStub()
        stub.respond(200, page(mergeable: "CONFLICTING", rollup: "SUCCESS"))
        let service = makeService(stub)
        defer { service.destroy() }
        var alerts: [[ClassifiedPr]] = []
        _ = service.alert.on { alerts.append($0) }
        await waitUntil { stub.calls >= 2 }
        stub.respond(200, page(mergeable: "MERGEABLE", rollup: "FAILURE"))
        await waitUntil {
            service.refresh()
            return !alerts.isEmpty
        }
        #expect(alerts.map { $0.map(\.kind) } == [[.ci]])
    }

    @Test("token recusado vira falha do GitHub e some quando volta a funcionar")
    func badTokenRaisesFault() async {
        let stub = GitHubStub()
        stub.respond(401)
        let service = makeService(stub)
        defer { service.destroy() }
        await waitUntil { service.badToken }
        #expect(service.badToken)
        stub.respond(200, page(mergeable: "MERGEABLE", rollup: "SUCCESS"))
        await waitUntil {
            service.refresh()
            return !service.badToken
        }
        #expect(!service.badToken)
    }
}
