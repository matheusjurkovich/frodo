import CoreGraphics
import Foundation
import Testing

@testable import FrodoCore

private let notification = PillActivity.notification(InterceptedNotification(app: "app", title: "t", body: "b"))
private let working = PillActivity.claudeWorking(session: makeSession("a"))
private let permission = PillActivity.claudePermission(session: makeSession("a", status: .waiting), request: makeRequest("a.1"))
private let waiting = PillActivity.claudeWaiting(session: makeSession("a", status: .waiting))
private let meeting = PillActivity.meeting(title: "Daily", startsAt: referenceDate)
private let media = PillActivity.media(makeTrack("t"))
private let recording = PillActivity.recording(startedAt: referenceDate)
private let volume = PillActivity.volume(percent: 40)
private let decision = PillActivity.decision(DecidedRequest(request: makeRequest("a.1"), session: nil, decision: .allow))

private func github(_ kind: PrKind) -> PillActivity {
    .github(pr: makePull(kind), more: 0)
}

@Suite("atividade da pílula")
struct PillActivityTests {
    @Test("notificação abre a aba Notificações e sessão trabalhando ou esperando abre a aba IA")
    func notificationAndWorkingSessionOpenTheirTab() {
        #expect(notification.clickTab == .notifications)
        #expect(working.clickTab == .claude)
        #expect(waiting.clickTab == .claude)
        #expect(decision.clickTab == .claude)
    }

    @Test("atividades sem aba própria não indicam aba")
    func activitiesWithoutATabIndicateNone() {
        for activity in [permission, meeting, media, recording, volume] {
            #expect(activity.clickTab == nil)
        }
    }

    @Test("atividades com botão de ação não abrem a ilha ao passar o mouse")
    func activitiesWithButtonsBlockHoverOpening() {
        for activity in [permission, waiting, meeting, media, recording] {
            #expect(activity.hasAction)
        }
    }

    @Test("notificação, volume e sessão trabalhando não têm botão de ação")
    func activitiesWithoutButtonsAllowHoverOpening() {
        for activity in [notification, volume, working, decision] {
            #expect(!activity.hasAction)
        }
    }

    @Test("gravação, falha grave, PR com conflito e CI são da família de perigo")
    func dangerFamily() {
        for activity in [recording, .fault(.wifi), .fault(.github), github(.conflict), github(.ci)] {
            #expect(activity.family == .danger, "\(activity)")
        }
    }

    @Test("permissão, sessão esperando, alterações pedidas e falha leve são da família de aviso")
    func warnFamily() {
        for activity in [permission, waiting, .fault(.hook), .fault(.agenda), github(.changes)] {
            #expect(activity.family == .warn, "\(activity)")
        }
    }

    @Test("reunião e PR para revisar são info, e permitido é ok")
    func infoAndOkFamilies() {
        #expect(meeting.family == .info)
        #expect(github(.review).family == .info)
        #expect(decision.family == .ok)
    }

    @Test("negado, notificação, volume, IA trabalhando e música ficam sem família")
    func neutralActivities() {
        let denied = PillActivity.decision(DecidedRequest(request: makeRequest("a.1"), session: nil, decision: .deny))
        for activity in [denied, notification, volume, working, media] {
            #expect(activity.family == nil, "\(activity)")
        }
    }

    @Test("a pílula começa pelo círculo do ícone só em quem tem círculo")
    func roundLead() {
        for activity in [permission, waiting, meeting, github(.ci), working, media] {
            #expect(activity.leadsRound, "\(activity)")
        }
        for activity in [recording, decision, .fault(.wifi), notification, volume] {
            #expect(!activity.leadsRound, "\(activity)")
        }
    }
}

@Suite("região de hover da pílula")
struct HoverRegionTests {
    @Test("em cima e embaixo a faixa é larga e baixa")
    func topAndBottomStripsAreWideAndShort() {
        for position in [IslandPosition.topLeft, .topCenter, .topRight, .bottomLeft, .bottomCenter, .bottomRight] {
            let region = islandHoverRegion(position: position)
            #expect(region.width > region.height)
        }
    }

    @Test("nas laterais a faixa é alta e estreita")
    func sideStripsAreTallAndNarrow() {
        for position in [IslandPosition.middleLeft, .middleRight] {
            let region = islandHoverRegion(position: position)
            #expect(region.height > region.width)
        }
    }
}
