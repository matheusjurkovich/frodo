import Foundation

private let windowNames = ["session": "5 h", "weekly": "semana"]

private func reading(_ provider: AiProvider, id: String, window: String, meter: Meter) -> QuotaReading {
    QuotaReading(id: id, provider: provider, name: provider.name, window: window, percent: meter.percent, level: meter.level)
}

public func quotaReadings(
    claude: (configDir: String, windows: [UsageWindow])?, codex: [Meter], gemini: [Meter], enabled: (AiProvider) -> Bool, now: Date
) -> [QuotaReading] {
    var readings: [QuotaReading] = []
    if enabled(.claude), let claude {
        let meters = claudeMeters(claude.windows, now: now)
        for key in ["session", "weekly"] {
            guard let meter = meters.first(where: { $0.key == key }), let name = windowNames[key] else { continue }
            readings.append(reading(.claude, id: "claude:\(claude.configDir):\(key)", window: name, meter: meter))
        }
    }
    if enabled(.codex) {
        for meter in codex {
            guard let name = windowNames[meter.key] else { continue }
            readings.append(reading(.codex, id: "codex:\(meter.key)", window: name, meter: meter))
        }
    }
    if enabled(.gemini) {
        for meter in gemini where meter.key == "daily" {
            readings.append(reading(.gemini, id: "gemini:daily", window: "dia", meter: meter))
        }
    }
    return readings
}
