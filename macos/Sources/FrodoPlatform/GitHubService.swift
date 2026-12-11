import FrodoCore
import Foundation

private let pollSeconds: TimeInterval = 5 * 60

public typealias GitHubPost = @Sendable (_ token: String, _ body: String) async throws -> HTTPResponse
public typealias GitHubToken = @Sendable () async -> String?

public func urlSessionGitHubPost(timeout: TimeInterval = 20) -> GitHubPost {
    { token, body in
        guard let url = URL(string: githubGraphqlURL) else { throw GitHubResponseError(message: "URL inválida") }
        var request = URLRequest(url: url, timeoutInterval: timeout)
        request.httpMethod = "POST"
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("frodo", forHTTPHeaderField: "User-Agent")
        request.httpBody = Data(body.utf8)
        let (data, response) = try await URLSession.shared.data(for: request)
        return HTTPResponse(status: (response as? HTTPURLResponse)?.statusCode ?? 0, body: String(decoding: data, as: UTF8.self))
    }
}

public func ghCliToken(runner: any CommandRunner = ProcessCommandRunner()) -> GitHubToken {
    {
        guard let gh = findProgram("gh"), let result = await runner.run(gh, arguments: ["auth", "token"], currentDirectory: nil), result.status == 0 else {
            return nil
        }
        let token = result.output.trimmingCharacters(in: .whitespacesAndNewlines)
        return token.isEmpty ? nil : token
    }
}

private struct UnauthorizedError: Error {}

@MainActor
public final class GitHubService: GitHubSource, Destroyable {
    public let changed = Event<Void>()
    public let alert = Event<[ClassifiedPr]>()
    public private(set) var badToken = false

    private let settings: FrodoSettings
    private let post: GitHubPost
    private let token: GitHubToken
    private let timer: TimerSlot
    private let disposables = Disposables()
    private var previous: [String: PrKind]?
    private var pulls: [ClassifiedPr] = []
    private var task: Task<Void, Never>?

    public init(settings: FrodoSettings, scheduler: Scheduler, post: @escaping GitHubPost = urlSessionGitHubPost(), token: @escaping GitHubToken = ghCliToken()) {
        self.settings = settings
        self.post = post
        self.token = token
        timer = TimerSlot(scheduler: scheduler)
        disposables.add(settings.onChanged(["github-enabled"]) { [weak self] in
            self?.previous = nil
            self?.refresh()
        })
        timer.every(pollSeconds) { [weak self] in self?.refresh() }
        refresh()
    }

    public func refresh() {
        guard task == nil else { return }
        task = Task { [weak self] in
            await self?.poll()
            self?.task = nil
        }
    }

    public func poll() async {
        guard settings.githubEnabled, let token = await token() else {
            previous = nil
            pulls = []
            setBadToken(false)
            return
        }
        do {
            let mine = try await search(token, review: false)
            let review = try await search(token, review: true)
            let classified = classifyAll(mergePulls(mine, review), previous: pulls)
            let fresh = newAlerts(previous, classified)
            previous = kindsByKey(classified)
            pulls = classified
            setBadToken(false)
            if !fresh.isEmpty { alert.emit(fresh) }
        } catch is UnauthorizedError {
            setBadToken(true)
        } catch {}
    }

    public func destroy() {
        task?.cancel()
        timer.stop()
        disposables.dispose()
        changed.clearListeners()
        alert.clearListeners()
    }

    private func search(_ token: String, review: Bool) async throws -> [PullRequest] {
        var found: [PullRequest] = []
        var after: String?
        for _ in 0 ..< githubMaxPages {
            let response = try await post(token, githubRequestBody(review: review, after: after))
            if response.status == 401 { throw UnauthorizedError() }
            guard response.status == 200 else { throw GitHubResponseError(message: "GitHub respondeu HTTP \(response.status)") }
            let page = try parseGitHubPage(response.body, reviewRequested: review)
            found += page.pulls
            guard let next = page.next else { break }
            after = next
        }
        return found
    }

    private func setBadToken(_ value: Bool) {
        guard value != badToken else { return }
        badToken = value
        changed.emit()
    }
}
