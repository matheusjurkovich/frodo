import Foundation

private let repoChars = 24
private let folderChars = 28
private let titleChars = 40
private let snippetChars = 24
private let branchChars = 28

public struct PillText: Equatable, Sendable {
    public let title: String
    public let detail: String

    public init(title: String, detail: String) {
        self.title = title
        self.detail = detail
    }
}

public func permissionText(_ session: SessionState, _ request: PendingRequest, home: String = NSHomeDirectory()) -> PillText {
    let folder = homeRelative(session.cwd, home: home)
    return PillText(title: request.summary, detail: "\(ellipsize(session.repo, max: repoChars)) · \(ellipsize(folder, max: folderChars))")
}

public func waitingText(_ session: SessionState) -> PillText {
    let step = session.step.isEmpty ? "" : " · \(ellipsize(session.step, max: snippetChars))"
    return PillText(title: ellipsize(session.repo, max: repoChars), detail: "Aguardando você\(step)")
}

public func decisionText(_ decided: DecidedRequest) -> PillText {
    switch decided.decision {
    case .allow:
        let place = decided.session.map { " no \(ellipsize($0.repo, max: repoChars))" } ?? ""
        return PillText(title: "Permitido uma vez", detail: "\(ellipsize(decided.request.summary, max: snippetChars)) rodando\(place)")
    case .deny:
        let who = decided.session.map { "o \($0.provider.name)" } ?? "a IA"
        return PillText(title: "Negado", detail: "\(who) vai propor outro caminho")
    }
}

public func githubText(_ alert: ClassifiedPr, more: Int) -> PillText {
    let files = "\(alert.pr.files) \(alert.pr.files == 1 ? "arquivo" : "arquivos")"
    let branch = ellipsize("\(alert.pr.head) → \(alert.pr.base)", max: branchChars)
    let extra = more > 0 ? " · mais \(more) \(more == 1 ? "PR" : "PRs")" : ""
    return PillText(title: ellipsize(alertTitle(alert), max: titleChars), detail: "\(files) · \(branch)\(extra)")
}
