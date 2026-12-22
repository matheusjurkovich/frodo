import AppKit
import FrodoCore
import SwiftUI

extension Color {
    init(hex: UInt32, opacity: Double = 1) {
        self.init(.sRGB, red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255, opacity: opacity)
    }

    init(hexString: String) {
        let cleaned = hexString.trimmingCharacters(in: CharacterSet(charactersIn: "#"))
        self.init(hex: UInt32(cleaned, radix: 16) ?? 0x808080)
    }
}

enum Theme {
    @MainActor
    private static func byStyle(_ solid: Color, frosted: Color? = nil, clear: Color) -> Color {
        switch Surface.shared.style {
        case .solid: solid
        case .frosted: frosted ?? clear
        case .clear: clear
        }
    }

    @MainActor
    static var island: Color {
        byStyle(Color(hex: 0x0A0A0B), frosted: Color(hex: 0x0A0A0B, opacity: 0.72), clear: Color(hex: 0x0A0A0B, opacity: 0.42))
    }

    static let shadow = Color.black

    @MainActor
    static var shadowStrength: Double {
        switch Surface.shared.style {
        case .solid: 1
        case .frosted: 0.72
        case .clear: 0.42
        }
    }

    static let glassMaterial: NSVisualEffectView.Material = .underWindowBackground

    static let islandBorder = Color.white.opacity(0.08)
    @MainActor static var card: Color { byStyle(Color(hex: 0x17171A), clear: Color(hex: 0x17171A, opacity: 0.25)) }
    @MainActor static var cardInner: Color { byStyle(Color(hex: 0x1F1F23), clear: Color(hex: 0x17171A, opacity: 0.25)) }
    @MainActor static var control: Color { byStyle(Color(hex: 0x232327), clear: Color(hex: 0x1F1F23, opacity: 0.45)) }
    @MainActor static var controlHover: Color { byStyle(Color(hex: 0x26262B), clear: Color.white.opacity(0.08)) }
    @MainActor static var track: Color { byStyle(Color(hex: 0x2A2A2F), clear: Color.white.opacity(0.14)) }
    static let divider = Color.white.opacity(0.06)
    static let accent = Color(nsColor: .controlAccentColor)
    static let accentText = Color(nsColor: .controlAccentColor).opacity(0.9)
    static let claude = Color(hex: 0xD97757)
    static let codex = Color(hex: 0x3DBE9C)
    static let gemini = Color(hex: 0x8AB4F8)
    static let text = Color(hex: 0xF4F4F5)
    static let textSecondary = Color(hex: 0xA1A1AA)
    static let ok = Color(hex: 0x86EFAC)
    static let warn = Color(hex: 0xFBBF24)
    static let warnTitle = Color(hex: 0xFDE68A)
    static let danger = Color(hex: 0xFCA5A5)
    static let dangerStrong = Color(hex: 0xF87171)
    static let opus = Color(hex: 0xD97757)
    static let sonnet = Color(hex: 0xF4C7B5)
    static let haiku = Color(hex: 0xA8553A)
    static let codexGpt = Color(hex: 0x3DBE9C)
    static let codexCodex = Color(hex: 0xA7E8D6)
    static let codexMini = Color(hex: 0x1F8A6E)
    static let geminiPro = Color(hex: 0x8AB4F8)
    static let geminiFlash = Color(hex: 0x4A7FD8)
    static let otherModel = Color(hex: 0x71717A)
    static let taskFill = Color(hex: 0xE4E4E7)
    static let amberBorder = Color(hex: 0x5C4410)
    static let ghostHover = Color.white.opacity(0.08)
    static let musicFill = Color(hex: 0x1E7A45)
    static let destructive = Color(hex: 0xB42318)
    static let destructiveHover = Color(hex: 0xC8321F)

    enum Performance {
        static let high = Color(hex: 0xF59E0B)
        static let muted = Color(hex: 0x71717A)
        static let confirmBackground = Color(hex: 0x2A1414)
        static let confirmText = Color(hex: 0xFDE2E2)
    }

    enum Size {
        static let islandWidth: CGFloat = 900
        static let panelPadding: CGFloat = 50
        static let headerHeight: CGFloat = 44
        static let pillHeight: CGFloat = 40
        static let pillActionHeight: CGFloat = 48
        static let pillButton: CGFloat = 36
        static let pillRoundInset: CGFloat = 6
        static let pillCircle: CGFloat = 32
        static let pillCircleWorking: CGFloat = 28
        static let pillCircleMedia: CGFloat = 36
        static let topMargin: CGFloat = 6
        static let maxIslandHeight: CGFloat = 760
        static let ringBase: CGFloat = 16
        static let ringLine: CGFloat = 3
    }

    enum Radius {
        static let island: CGFloat = 28
        static let card: CGFloat = 18
        static let item: CGFloat = 14
        static let row: CGFloat = 12
        static let control: CGFloat = 10
        static let tile: CGFloat = 8
        static let kbd: CGFloat = 6
        static let bar: CGFloat = 2
        static let hairline: CGFloat = 1
        static let pillTall: CGFloat = 24
        static let full: CGFloat = 999
    }

    enum Font {
        static func label(_ weight: SwiftUI.Font.Weight = .regular) -> SwiftUI.Font { .system(size: 12, weight: weight) }
        static func body(_ weight: SwiftUI.Font.Weight = .regular) -> SwiftUI.Font { .system(size: 14, weight: weight) }
        static func title(_ weight: SwiftUI.Font.Weight = .medium) -> SwiftUI.Font { .system(size: 18, weight: weight) }
        static func number(_ weight: SwiftUI.Font.Weight = .medium) -> SwiftUI.Font { .system(size: 18, weight: weight, design: .rounded) }
        static func display(_ weight: SwiftUI.Font.Weight = .medium) -> SwiftUI.Font { .system(size: 24, weight: weight) }
        static func mono() -> SwiftUI.Font { .system(size: 12, design: .monospaced) }
        static func monoBody() -> SwiftUI.Font { .system(size: 14, design: .monospaced) }
    }

    struct FamilyColors {
        let border: Color
        let fill: Color
        let icon: Color
        let text: Color
    }

    static func colors(for family: StateFamily) -> FamilyColors {
        switch family {
        case .danger: FamilyColors(border: Color(hex: 0x5C1D1D), fill: Color(hex: 0x2A1414), icon: dangerStrong, text: danger)
        case .warn: FamilyColors(border: amberBorder, fill: Color(hex: 0x3A2C0A), icon: warn, text: warnTitle)
        case .info: FamilyColors(border: Color(hex: 0x2C4370), fill: Color(hex: 0x1A2740), icon: Color(hex: 0x8AB4F8), text: Color(hex: 0x8AB4F8))
        case .ok: FamilyColors(border: Color(hex: 0x1F5C3A), fill: Color(hex: 0x0F2A1C), icon: ok, text: ok)
        }
    }

    static func pillFill(for provider: AiProvider) -> Color {
        switch provider {
        case .claude: Color(hex: 0x2A1A14)
        case .codex: Color(hex: 0x12261F)
        case .gemini: Color(hex: 0x1A2130)
        }
    }

    static func color(for level: FrodoLevel) -> Color {
        switch level {
        case .ok: claude
        case .warn: warn
        case .crit: dangerStrong
        }
    }

    static func color(for provider: AiProvider) -> Color {
        switch provider {
        case .claude: claude
        case .codex: codex
        case .gemini: gemini
        }
    }

    static func color(for provider: AiProvider, level: FrodoLevel) -> Color {
        level == .ok ? color(for: provider) : color(for: level)
    }

    @MainActor
    static func color(forBar bar: Bar, provider: AiProvider) -> Color {
        if bar.future { return track }
        return bar.current ? color(for: provider) : color(for: provider).opacity(0.5)
    }

    static func color(for status: SessionStatus) -> Color {
        switch status {
        case .working: claude
        case .waiting: warn
        case .done: ok
        case .idle: textSecondary
        }
    }

    static func color(forModel family: String) -> Color {
        switch family {
        case "Opus": opus
        case "Sonnet": sonnet
        case "Haiku": haiku
        case "codex-gpt": codexGpt
        case "codex-codex": codexCodex
        case "codex-mini": codexMini
        case "gemini-pro": geminiPro
        case "gemini-flash": geminiFlash
        default: otherModel
        }
    }

    enum Snapshot {
        static let backdrop = Color(white: 0.32)
        static let iconTop = Color(hex: 0x1F1F23)
        static let iconBottom = Color(hex: 0x0A0A0B)
        static let iconPill = Color(hex: 0x000000)
        static let iconIsland = Color(hex: 0x17171A)
        static let stripes = [Color(hex: 0xE5484D), Color(hex: 0x3E63DD), Color(hex: 0xF5D90A), Color(hex: 0x30A46C)]
    }
}
