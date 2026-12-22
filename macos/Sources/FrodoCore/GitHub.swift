import Foundation

public let githubGraphqlURL = "https://api.github.com/graphql"
public let githubMaxPages = 5

private let pageSize = 20
private let searchBase = "is:pr is:open archived:false"
private let githubQuery = """
    query Frodo($q: String!, $after: String) {
      viewer { login }
      search(query: $q, type: ISSUE, first: \(pageSize), after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes {
          ... on PullRequest {
            number
            title
            url
            headRefName
            baseRefName
            author { login }
            repository { nameWithOwner }
            changedFiles
            updatedAt
            mergeable
            reviewDecision
            commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
          }
        }
      }
    }
    """

public enum PrKind: String, CaseIterable, Sendable {
    case conflict
    case changes
    case ci
    case review

    public var family: StateFamily {
        switch self {
        case .conflict, .ci: .danger
        case .changes: .warn
        case .review: .info
        }
    }
}

public struct PullRequest: Equatable, Sendable {
    public let key: String
    public let repo: String
    public let number: Int
    public let title: String
    public let url: String
    public let head: String
    public let base: String
    public let author: String
    public let files: Int
    public let updatedAt: Date
    public let mergeable: String
    public let reviewDecision: String?
    public let rollup: String?
    public let reviewRequested: Bool

    public init(
        repo: String, number: Int, title: String, url: String, head: String, base: String, author: String, files: Int, updatedAt: Date,
        mergeable: String, reviewDecision: String?, rollup: String?, reviewRequested: Bool
    ) {
        key = "\(repo)#\(number)"
        self.repo = repo
        self.number = number
        self.title = title
        self.url = url
        self.head = head
        self.base = base
        self.author = author
        self.files = files
        self.updatedAt = updatedAt
        self.mergeable = mergeable
        self.reviewDecision = reviewDecision
        self.rollup = rollup
        self.reviewRequested = reviewRequested
    }

    func with(mergeable: String) -> PullRequest {
        PullRequest(
            repo: repo, number: number, title: title, url: url, head: head, base: base, author: author, files: files, updatedAt: updatedAt,
            mergeable: mergeable, reviewDecision: reviewDecision, rollup: rollup, reviewRequested: reviewRequested
        )
    }
}

public struct ClassifiedPr: Equatable, Sendable {
    public let pr: PullRequest
    public let kind: PrKind

    public init(pr: PullRequest, kind: PrKind) {
        self.pr = pr
        self.kind = kind
    }
}

public struct GitHubPage: Equatable, Sendable {
    public let pulls: [PullRequest]
    public let next: String?
}

public struct GitHubResponseError: Error, Equatable {
    public let message: String

    public init(message: String) {
        self.message = message
    }
}

private struct RequestBody: Encodable {
    struct Variables: Encodable {
        let q: String
        let after: String?
    }

    let query: String
    let variables: Variables
}

public func githubRequestBody(review: Bool, after: String?) -> String {
    let who = review ? "user-review-requested:@me" : "author:@me"
    let body = RequestBody(query: githubQuery, variables: .init(q: "\(searchBase) \(who)", after: after))
    let data = (try? JSONEncoder().encode(body)) ?? Data()
    return String(decoding: data, as: UTF8.self)
}

private func parsePull(_ value: JSONValue, reviewRequested: Bool) -> PullRequest? {
    guard let repo = value.field("repository", "nameWithOwner")?.nonEmptyString, let number = boundedInteger(value.field("number")),
        let url = value.field("url")?.nonEmptyString
    else { return nil }
    let updatedAt = value.field("updatedAt")?.string.flatMap { try? Date($0, strategy: .iso8601) } ?? Date(timeIntervalSince1970: 0)
    let rollup = value.field("commits", "nodes")?.array?.first?.field("commit", "statusCheckRollup", "state")?.string
    return PullRequest(
        repo: repo, number: number, title: value.field("title")?.string ?? "", url: url, head: value.field("headRefName")?.string ?? "",
        base: value.field("baseRefName")?.string ?? "", author: value.field("author", "login")?.nonEmptyString ?? "ghost",
        files: boundedInteger(value.field("changedFiles")) ?? 0, updatedAt: updatedAt, mergeable: value.field("mergeable")?.string ?? "UNKNOWN",
        reviewDecision: value.field("reviewDecision")?.string, rollup: rollup, reviewRequested: reviewRequested
    )
}

public func parseGitHubPage(_ body: String, reviewRequested: Bool) throws -> GitHubPage {
    let parsed = JSONValue(text: body)
    guard let search = parsed?.field("data", "search"), search.object != nil else {
        throw GitHubResponseError(message: parsed?.field("errors")?.array?.first?.field("message")?.string ?? "Resposta inesperada do GitHub")
    }
    let pulls = (search.field("nodes")?.array ?? []).compactMap { parsePull($0, reviewRequested: reviewRequested) }
    let more = search.field("pageInfo", "hasNextPage")?.bool == true
    return GitHubPage(pulls: pulls, next: more ? search.field("pageInfo", "endCursor")?.nonEmptyString : nil)
}

public func mergePulls(_ mine: [PullRequest], _ review: [PullRequest]) -> [PullRequest] {
    var seen = Set<String>()
    return (mine + review).filter { seen.insert($0.key).inserted }
}

public func classify(_ pr: PullRequest) -> PrKind? {
    if pr.reviewRequested { return .review }
    if pr.mergeable == "CONFLICTING" { return .conflict }
    if pr.reviewDecision == "CHANGES_REQUESTED" { return .changes }
    if pr.rollup == "FAILURE" || pr.rollup == "ERROR" { return .ci }
    return nil
}

public func classifyAll(_ pulls: [PullRequest], previous: [ClassifiedPr]) -> [ClassifiedPr] {
    let before = Dictionary(previous.map { ($0.pr.key, $0.pr.mergeable) }, uniquingKeysWith: { first, _ in first })
    let order = PrKind.allCases
    return pulls.compactMap { pull in
        let resolved = pull.mergeable == "UNKNOWN" ? pull.with(mergeable: before[pull.key] ?? "UNKNOWN") : pull
        return classify(resolved).map { ClassifiedPr(pr: resolved, kind: $0) }
    }
    .sorted { first, second in
        let a = order.firstIndex(of: first.kind) ?? 0
        let b = order.firstIndex(of: second.kind) ?? 0
        return a == b ? first.pr.updatedAt > second.pr.updatedAt : a < b
    }
}

public func kindsByKey(_ prs: [ClassifiedPr]) -> [String: PrKind] {
    Dictionary(prs.map { ($0.pr.key, $0.kind) }, uniquingKeysWith: { first, _ in first })
}

public func newAlerts(_ previous: [String: PrKind]?, _ current: [ClassifiedPr]) -> [ClassifiedPr] {
    guard let previous else { return [] }
    return current.filter { previous[$0.pr.key] != $0.kind }
}

public func shortRef(_ pr: PullRequest) -> String {
    "\(pr.repo.split(separator: "/").last.map(String.init) ?? pr.repo)#\(pr.number)"
}

public func alertTitle(_ pr: ClassifiedPr) -> String {
    let ref = shortRef(pr.pr)
    switch pr.kind {
    case .conflict: return "\(ref) está com conflito"
    case .changes: return "\(ref) tem alterações pedidas"
    case .ci: return "\(ref) está com CI falhando"
    case .review: return "@\(pr.pr.author) pediu sua revisão em \(ref)"
    }
}

public func alertURL(_ pr: ClassifiedPr) -> String {
    switch pr.kind {
    case .ci: "\(pr.pr.url)/checks"
    case .review: "\(pr.pr.url)/files"
    case .conflict, .changes: pr.pr.url
    }
}
