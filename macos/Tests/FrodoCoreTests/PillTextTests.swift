import Testing

@testable import FrodoCore

@Suite("textos da pílula")
struct PillTextTests {
    @Test("permissão mostra o comando e, embaixo, repositório e pasta")
    func permission() {
        let session = makeSession("a", status: .waiting, cwd: "/srv/loja-api")
        let text = permissionText(session, makeRequest("a.1", summary: "rm -rf node_modules && npm ci"))
        #expect(text == PillText(title: "rm -rf node_modules && npm ci", detail: "loja-api · /srv/loja-api"))
    }

    @Test("a pasta da permissão troca a home por ~ e é cortada quando longa")
    func permissionFolder() {
        let home = makeSession("a", cwd: "/Users/eu/p/loja-api")
        #expect(permissionText(home, makeRequest("a.1"), home: "/Users/eu").detail == "loja-api · ~/p/loja-api")
        let long = makeSession("a", cwd: "/srv/\(String(repeating: "x", count: 40))")
        #expect(permissionText(long, makeRequest("a.1")).detail == "loja-api · /srv/\(String(repeating: "x", count: 22))…")
    }

    @Test("sessão esperando mostra Aguardando você, com o passo quando há")
    func waiting() {
        #expect(waitingText(makeSession("a", status: .waiting)) == PillText(title: "loja-api", detail: "Aguardando você"))
        #expect(waitingText(makeSession("a", step: "Bash npm test", status: .waiting)).detail == "Aguardando você · Bash npm test")
        let long = waitingText(makeSession("a", step: "Bash npm run build --workspace loja", status: .waiting))
        #expect(long.detail == "Aguardando você · Bash npm run build --wo…")
    }

    @Test("permitido diz o comando que roda e onde")
    func allowed() {
        let request = makeRequest("a.1", summary: "npm ci")
        let known = decisionText(DecidedRequest(request: request, session: makeSession("a"), decision: .allow))
        #expect(known == PillText(title: "Permitido uma vez", detail: "npm ci rodando no loja-api"))
        #expect(decisionText(DecidedRequest(request: request, session: nil, decision: .allow)).detail == "npm ci rodando")
        let long = makeRequest("a.1", summary: "rm -rf node_modules && npm ci")
        #expect(decisionText(DecidedRequest(request: long, session: nil, decision: .allow)).detail == "rm -rf node_modules && … rodando")
    }

    @Test("negado diz quem vai propor outro caminho")
    func denied() {
        let request = makeRequest("a.1")
        let known = decisionText(DecidedRequest(request: request, session: makeSession("a", provider: .codex), decision: .deny))
        #expect(known == PillText(title: "Negado", detail: "o Codex vai propor outro caminho"))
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
