import Testing

@testable import FrodoCore

@Suite("textos da pílula")
struct PillTextTests {
    @Test("permissão mostra o comando e, embaixo, a ferramenta e o repositório")
    func permission() {
        let session = makeSession("a", status: .waiting, repo: "field-api")
        let command = "npm --prefix linux ci && npm --prefix linux run check"
        #expect(permissionText(session, makeRequest("a.1", summary: command)) == PillText(title: command, detail: "Bash · field-api"))
        #expect(permissionText(session, makeRequest("a.1", tool: "Edit", summary: "main.ts")).detail == "Edit · field-api")
    }

    @Test("permissão não repete a ferramenta que já está na primeira linha")
    func permissionToolOnce() {
        let session = makeSession("a", repo: "field-api")
        func detail(_ tool: String) -> String {
            permissionText(session, makeRequest("a.1", tool: tool, summary: requestSummary(nil, tool: tool))).detail
        }
        #expect(detail("WebFetch") == "field-api")
        #expect(detail("mcp__claude_ai_Google_Calendar__create_event") == "field-api")
        #expect(detail("mcp__1a59c906-04da-521d-bda7-7f71b9f9e01c__update") == "field-api")
    }

    @Test("repositório longo é cortado sem levar junto a ferramenta")
    func permissionLongRepo() {
        let session = makeSession("a", repo: String(repeating: "x", count: 40))
        #expect(permissionText(session, makeRequest("a.1")).detail == "Bash · \(String(repeating: "x", count: 23))…")
    }

    @Test("sessão esperando mostra Aguardando você, com o passo quando há")
    func waiting() {
        #expect(waitingText(makeSession("a", status: .waiting)) == PillText(title: "loja-api", detail: "Aguardando você"))
        #expect(waitingText(makeSession("a", step: "Bash npm test", status: .waiting)).detail == "Aguardando você · Bash npm test")
        let long = waitingText(makeSession("a", step: "Bash npm run build --workspace loja", status: .waiting))
        #expect(long.detail == "Aguardando você · Bash npm run build --wo…")
    }

    @Test("permitido separa o comando do repositório e não diz rodando")
    func allowed() {
        let request = makeRequest("a.1", summary: "npm ci")
        let known = decisionText(DecidedRequest(request: request, session: makeSession("a"), decision: .allow))
        #expect(known == DecisionText(title: "Permitido uma vez", command: "npm ci", detail: "loja-api"))
        let unknown = decisionText(DecidedRequest(request: request, session: nil, decision: .allow))
        #expect(unknown == DecisionText(title: "Permitido uma vez", command: "npm ci", detail: nil))
        let long = makeRequest("a.1", summary: "rm -rf node_modules && npm ci")
        #expect(decisionText(DecidedRequest(request: long, session: nil, decision: .allow)).command == "rm -rf node_modules && …")
    }

    @Test("negado diz quem vai propor outro caminho, sem comando")
    func denied() {
        let request = makeRequest("a.1")
        let known = decisionText(DecidedRequest(request: request, session: makeSession("a", provider: .codex), decision: .deny))
        #expect(known == DecisionText(title: "Negado", command: nil, detail: "o Codex vai propor outro caminho"))
        #expect(decisionText(DecidedRequest(request: request, session: nil, decision: .deny)).detail == "a IA vai propor outro caminho")
    }

    @Test("PR mostra arquivos, branch e quantos mais esperam")
    func github() {
        #expect(githubText(makePull(.ci), more: 0) == PillText(title: "loja-api#42 está com CI falhando", detail: "6 arquivos · feat/carrinho → main"))
        #expect(githubText(makePull(.ci, files: 1), more: 1).detail == "1 arquivo · feat/carrinho → main · mais 1 PR")
        #expect(githubText(makePull(.ci), more: 3).detail == "6 arquivos · feat/carrinho → main · mais 3 PRs")
    }

    @Test("branch longa é cortada sem levar junto o mais N PRs")
    func githubLongBranch() {
        let text = githubText(makePull(.ci, head: "feat/carrinho-com-cupom-e-frete-gratis"), more: 2)
        #expect(text.detail == "6 arquivos · feat/carrinho-com-cupom-e-f… · mais 2 PRs")
    }
}
