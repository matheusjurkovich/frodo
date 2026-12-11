import Foundation
import Testing

@testable import FrodoCore

private func pull(
    _ number: Int, mergeable: String = "MERGEABLE", decision: String? = nil, rollup: String? = nil, review: Bool = false, updated: TimeInterval = 0
) -> PullRequest {
    PullRequest(
        repo: "eu/frodo", number: number, title: "PR \(number)", url: "https://github.com/eu/frodo/pull/\(number)", head: "feat", base: "master",
        author: "ana", files: 3, updatedAt: Date(timeIntervalSince1970: updated), mergeable: mergeable, reviewDecision: decision, rollup: rollup,
        reviewRequested: review
    )
}

private let page = #"""
{"data":{"viewer":{"login":"eu"},"search":{"pageInfo":{"hasNextPage":true,"endCursor":"c1"},"nodes":[
{"number":7,"title":"Corrige","url":"https://github.com/eu/frodo/pull/7","headRefName":"fix","baseRefName":"master","author":{"login":"ana"},
"repository":{"nameWithOwner":"eu/frodo"},"changedFiles":2,"updatedAt":"2026-12-11T10:00:00Z","mergeable":"CONFLICTING","reviewDecision":null,
"commits":{"nodes":[{"commit":{"statusCheckRollup":{"state":"FAILURE"}}}]}},
{"title":"sem número"}
]}}}
"""#

@Suite("GitHub")
struct GitHubTests {
    @Test("lê a página da busca, pula o que não é PR e guarda o cursor")
    func parsesPage() throws {
        let parsed = try parseGitHubPage(page, reviewRequested: false)
        #expect(parsed.next == "c1")
        #expect(parsed.pulls.count == 1)
        let first = try #require(parsed.pulls.first)
        #expect(first.key == "eu/frodo#7")
        #expect(first.head == "fix")
        #expect(first.mergeable == "CONFLICTING")
        #expect(first.rollup == "FAILURE")
        #expect(first.files == 2)
    }

    @Test("erro do GraphQL vira erro com a mensagem")
    func graphqlError() {
        #expect(throws: GitHubResponseError(message: "Bad credentials")) {
            try parseGitHubPage(#"{"errors":[{"message":"Bad credentials"}]}"#, reviewRequested: false)
        }
    }

    @Test("revisão pedida vence conflito, que vence alterações, que vence CI")
    func classifies() {
        #expect(classify(pull(1, mergeable: "CONFLICTING", review: true)) == .review)
        #expect(classify(pull(1, mergeable: "CONFLICTING", decision: "CHANGES_REQUESTED")) == .conflict)
        #expect(classify(pull(1, decision: "CHANGES_REQUESTED", rollup: "FAILURE")) == .changes)
        #expect(classify(pull(1, rollup: "ERROR")) == .ci)
        #expect(classify(pull(1, decision: "APPROVED", rollup: "SUCCESS")) == nil)
    }

    @Test("mergeable desconhecido herda o valor anterior")
    func unknownMergeableKeepsPrevious() {
        let before = classifyAll([pull(1, mergeable: "CONFLICTING")], previous: [])
        #expect(classifyAll([pull(1, mergeable: "UNKNOWN")], previous: before).map(\.kind) == [.conflict])
    }

    @Test("ordena pelo tipo e depois pelo mais recente")
    func sorts() {
        let sorted = classifyAll([pull(1, rollup: "FAILURE", updated: 1), pull(2, rollup: "FAILURE", updated: 2), pull(3, mergeable: "CONFLICTING")], previous: [])
        #expect(sorted.map(\.pr.key) == ["eu/frodo#3", "eu/frodo#2", "eu/frodo#1"])
    }

    @Test("PR que aparece nas duas buscas entra uma vez só")
    func mergesOnce() {
        #expect(mergePulls([pull(1)], [pull(1, review: true), pull(2)]).map(\.key) == ["eu/frodo#1", "eu/frodo#2"])
    }

    @Test("a primeira leitura não alerta; depois só o que mudou de tipo")
    func newAlertsOnlyOnChange() {
        let ci = ClassifiedPr(pr: pull(1), kind: .ci)
        #expect(newAlerts(nil, [ci]).isEmpty)
        #expect(newAlerts(["eu/frodo#1": .ci], [ci]).isEmpty)
        #expect(newAlerts(["eu/frodo#1": .conflict], [ci]) == [ci])
        #expect(newAlerts([:], [ci]) == [ci])
    }

    @Test("título e link do alerta seguem o tipo")
    func titlesAndLinks() {
        #expect(alertTitle(ClassifiedPr(pr: pull(7), kind: .ci)) == "frodo#7 está com CI falhando")
        #expect(alertTitle(ClassifiedPr(pr: pull(7), kind: .review)) == "@ana pediu sua revisão em frodo#7")
        #expect(alertURL(ClassifiedPr(pr: pull(7), kind: .ci)) == "https://github.com/eu/frodo/pull/7/checks")
        #expect(alertURL(ClassifiedPr(pr: pull(7), kind: .review)) == "https://github.com/eu/frodo/pull/7/files")
    }

    @Test("a busca pede os PRs do usuário ou a revisão pedida, com o cursor")
    func requestBody() throws {
        let body = try #require(JSONValue(text: githubRequestBody(review: true, after: "c1")))
        #expect(body.field("variables", "q")?.string == "is:pr is:open archived:false user-review-requested:@me")
        #expect(body.field("variables", "after")?.string == "c1")
        #expect(body.field("query")?.string?.contains("statusCheckRollup") == true)
    }
}
