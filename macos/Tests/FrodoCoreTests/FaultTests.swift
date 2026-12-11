import Testing

@testable import FrodoCore

private func inputs(claude: Bool = true, hook: Bool = false, wifi: Bool = false, agenda: Bool = false) -> FaultInputs {
    FaultInputs(claudeEnabled: claude, hookMissing: hook, wifiFailed: wifi, calendarAttention: agenda)
}

@Suite("falha")
struct FaultTests {
    @Test("sem falha não há atividade")
    func noFault() {
        #expect(pickFault(inputs()) == nil)
    }

    @Test("Wi-Fi vence o hook, que vence a agenda")
    func priority() {
        #expect(pickFault(inputs(hook: true, wifi: true, agenda: true)) == .wifi)
        #expect(pickFault(inputs(hook: true, agenda: true)) == .hook)
        #expect(pickFault(inputs(agenda: true)) == .agenda)
    }

    @Test("hook ausente só conta com o Claude ligado")
    func hookNeedsClaude() {
        #expect(pickFault(inputs(claude: false, hook: true)) == nil)
    }

    @Test("cada falha leva à aba que resolve")
    func tabs() {
        #expect(FaultKind.wifi.tab == .general)
        #expect(FaultKind.hook.tab == .claude)
        #expect(FaultKind.agenda.tab == .calendar)
        #expect(PillActivity.fault(.agenda).clickTab == .calendar)
        #expect(!PillActivity.fault(.agenda).hasAction)
    }
}
