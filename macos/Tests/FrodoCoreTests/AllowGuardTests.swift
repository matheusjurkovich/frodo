import Foundation
import Testing

@testable import FrodoCore

private func asking(_ key: String, step: String = "") -> PillActivity {
    .claudePermission(session: makeSession("a", step: step, status: .waiting), request: makeRequest(key))
}

private func place(
    _ activity: PillActivity?, isOpen: Bool = false, presence: PillPresence = .pill, peeking: Bool = false, position: IslandPosition = .topCenter
) -> String? {
    requestPlace(activity, isOpen: isOpen, presence: presence, peeking: peeking, position: position)
}

private func settled() -> AllowGuard {
    var clicks = AllowGuard()
    clicks.place(place(asking("a.1")), at: 1000)
    return clicks
}

private func blockedAfter(_ places: String?...) -> Bool {
    var clicks = settled()
    for next in places { clicks.place(next, at: 5000) }
    return clicks.blocked(at: 5000.1) && !clicks.blocked(at: 5000.61)
}

@Suite("trava de clique no pedido de permissão")
struct AllowGuardTests {
    @Test("ignora o clique nos primeiros 600 ms do pedido que apareceu")
    func blocksNewRequest() {
        #expect(settled().blocked(at: 1000))
        #expect(settled().blocked(at: 1000.59))
        #expect(!settled().blocked(at: 1000.61))
    }

    @Test("trava de novo quando outro pedido entra no lugar")
    func blocksSwappedRequest() {
        #expect(blockedAfter(place(asking("a.2"))))
    }

    @Test("trava de novo quando a pílula muda de lugar")
    func blocksMovedPill() {
        #expect(blockedAfter(place(asking("a.1"), position: .bottomCenter)))
    }

    @Test("trava de novo quando a ilha fecha e o pedido volta a ficar à vista")
    func blocksAfterClosing() {
        #expect(blockedAfter(place(asking("a.1"), isOpen: true), place(asking("a.1"))))
    }

    @Test("trava de novo quando a espiada da hora acaba")
    func blocksAfterPeek() {
        #expect(blockedAfter(place(asking("a.1"), peeking: true), place(asking("a.1"))))
    }

    @Test("trava de novo quando a lingueta ou a pílula escondida volta a ser pílula")
    func blocksAfterCover() {
        for presence in [PillPresence.tongue, .hidden] {
            #expect(blockedAfter(place(asking("a.1"), presence: presence), place(asking("a.1"))), "\(presence)")
        }
    }

    @Test("trava de novo quando o pedido volta depois de uma notificação")
    func blocksAfterNotification() {
        #expect(blockedAfter(place(.notification(makeNotification("t"))), place(asking("a.1"))))
    }

    @Test("não trava quando só muda o passo da sessão")
    func keepsReleasedWhenOnlyStepChanges() {
        var clicks = settled()
        clicks.place(place(asking("a.1", step: "Bash npm test")), at: 5000)
        #expect(!clicks.blocked(at: 5000.1))
    }
}
