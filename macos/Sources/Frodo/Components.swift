import FrodoCore
import SwiftUI

struct HoverBackground: ViewModifier {
    let base: Color
    let hover: Color
    let radius: CGFloat
    @State private var hovering = false

    func body(content: Content) -> some View {
        content
            .background(RoundedRectangle(cornerRadius: radius, style: .continuous).fill(hovering ? hover : base))
            .onHover { hovering = $0 }
            .animation(Motion.hover, value: hovering)
    }
}

extension View {
    @MainActor
    func hoverBackground(_ base: Color = Theme.control, hover: Color = Theme.controlHover, radius: CGFloat = Theme.Radius.row) -> some View {
        modifier(HoverBackground(base: base, hover: hover, radius: radius))
    }
}

extension View {
    @MainActor
    func innerCard(radius: CGFloat = Theme.Radius.item) -> some View {
        background(RoundedRectangle(cornerRadius: radius, style: .continuous).fill(Theme.cardInner))
    }
}

struct CardView<Content: View, Trailing: View>: View {
    let title: String?
    let hasTrailing: Bool
    let content: Content
    let trailing: Trailing

    init(title: String? = nil, @ViewBuilder content: () -> Content, @ViewBuilder trailing: () -> Trailing) {
        self.title = title
        hasTrailing = true
        self.content = content()
        self.trailing = trailing()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            if title != nil || hasTrailing {
                HStack {
                    if let title { Text(title).font(Theme.Font.title()).foregroundStyle(Theme.text) }
                    Spacer(minLength: 8)
                    trailing
                }
            }
            content
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: Theme.Radius.card, style: .continuous).fill(Theme.card))
    }
}

extension CardView where Trailing == EmptyView {
    init(title: String? = nil, @ViewBuilder content: () -> Content) {
        self.title = title
        hasTrailing = false
        self.content = content()
        trailing = EmptyView()
    }
}

struct FilterChip: View {
    let title: String
    let selected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title).font(Theme.Font.label(.medium)).foregroundStyle(selected ? Theme.text : Theme.textSecondary)
                .padding(.horizontal, 10).frame(height: 24)
                .background(Capsule().fill(selected ? Theme.controlHover : Theme.control))
        }
        .buttonStyle(.plain)
    }
}

struct TileButton<Label: View>: View {
    let highlighted: Bool
    let action: () -> Void
    let label: Label

    init(highlighted: Bool = false, action: @escaping () -> Void, @ViewBuilder label: () -> Label) {
        self.highlighted = highlighted
        self.action = action
        self.label = label()
    }

    var body: some View {
        Button(action: action) {
            VStack(spacing: 6) { label }
                .frame(maxWidth: .infinity)
                .frame(height: 64)
                .hoverBackground(highlighted ? Theme.accent : Theme.control, radius: Theme.Radius.card)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

struct IconButton: View {
    let icon: String
    var size: CGFloat = 36
    var iconSize: CGFloat = 16
    var tint: Color = Theme.text
    var help: String?
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            FrodoIcon(name: icon, size: iconSize, color: tint)
                .frame(width: size, height: size)
                .hoverBackground(Theme.control, radius: Theme.Radius.full)
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .help(help ?? "")
    }
}

struct TextButton: View {
    enum Kind { case primary, secondary, danger, destructive, outlineDanger, outlineWarn }

    let title: String
    var kind: Kind = .secondary
    var compact = false
    var height: CGFloat?
    let action: () -> Void
    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(Theme.Font.body(.medium))
                .foregroundStyle(foreground)
                .padding(.horizontal, compact ? 10 : 14)
                .frame(height: height ?? (compact ? 26 : 32))
                .contentShape(Capsule())
                .hoverBackground(fill, hover: hoverFill, radius: Theme.Radius.full)
                .overlay(Capsule().strokeBorder(outline, lineWidth: 1))
        }
        .buttonStyle(.plain)
        .opacity(isEnabled ? 1 : 0.4)
    }

    private var foreground: Color {
        switch kind {
        case .primary, .destructive: .white
        case .secondary: Theme.text
        case .danger, .outlineDanger: Theme.danger
        case .outlineWarn: Theme.warnTitle
        }
    }

    private var outline: Color {
        switch kind {
        case .primary, .secondary, .danger, .destructive: .clear
        case .outlineDanger: Theme.colors(for: .danger).border
        case .outlineWarn: Theme.warn
        }
    }

    private var fill: Color {
        switch kind {
        case .primary: Theme.accent
        case .destructive: Theme.destructive
        case .secondary, .danger: Theme.control
        case .outlineDanger, .outlineWarn: .clear
        }
    }

    private var hoverFill: Color {
        switch kind {
        case .primary: Theme.accent.opacity(0.85)
        case .destructive: Theme.destructiveHover
        case .secondary, .danger: Theme.controlHover
        case .outlineDanger, .outlineWarn: Theme.ghostHover
        }
    }
}

struct WrapLayout: Layout {
    var spacing: CGFloat = 8
    var lineSpacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(width: proposal.width ?? .infinity, subviews: subviews).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let origins = arrange(width: bounds.width, subviews: subviews).origins
        for (index, origin) in origins.enumerated() {
            subviews[index].place(at: CGPoint(x: bounds.minX + origin.x, y: bounds.minY + origin.y), proposal: .unspecified)
        }
    }

    private func arrange(width: CGFloat, subviews: Subviews) -> (size: CGSize, origins: [CGPoint]) {
        var origins: [CGPoint] = []
        var cursorX: CGFloat = 0
        var cursorY: CGFloat = 0
        var lineHeight: CGFloat = 0
        var usedWidth: CGFloat = 0
        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if cursorX > 0, cursorX + size.width > width {
                cursorX = 0
                cursorY += lineHeight + lineSpacing
                lineHeight = 0
            }
            origins.append(CGPoint(x: cursorX, y: cursorY))
            cursorX += size.width + spacing
            lineHeight = max(lineHeight, size.height)
            usedWidth = max(usedWidth, cursorX - spacing)
        }
        return (CGSize(width: usedWidth, height: cursorY + lineHeight), origins)
    }
}

struct CappedWidth: Layout {
    let limit: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let content = subviews.first else { return .zero }
        return content.sizeThatFits(capped(content))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let content = subviews.first else { return }
        content.place(at: bounds.origin, proposal: capped(content))
    }

    private func capped(_ content: LayoutSubview) -> ProposedViewSize {
        content.sizeThatFits(.unspecified).width > limit ? ProposedViewSize(width: limit, height: nil) : .unspecified
    }
}

struct Chip: View {
    let text: String
    var tint: Color = Theme.textSecondary

    var body: some View {
        Text(text)
            .font(Theme.Font.label(.medium))
            .foregroundStyle(tint)
            .padding(.horizontal, 8)
            .frame(height: 20)
            .background(Capsule().fill(Theme.control))
    }
}

struct ProgressBar: View {
    let fraction: Double
    var tint: Color = Theme.claude
    var marker: Double?
    var height: CGFloat = 8

    var body: some View {
        GeometryReader { proxy in
            ZStack(alignment: .leading) {
                Capsule().fill(Theme.track)
                Capsule().fill(tint).frame(width: max(height, proxy.size.width * min(1, max(0, fraction))))
                if let marker {
                    Rectangle().fill(Theme.text.opacity(0.7)).frame(width: 2, height: height + 4)
                        .offset(x: proxy.size.width * min(1, max(0, marker)) - 1)
                }
            }
        }
        .frame(height: height)
        .animation(Motion.soft, value: fraction)
    }
}

struct StatusDot: View {
    let color: Color
    var size: CGFloat = 8

    var body: some View {
        Circle().fill(color).frame(width: size, height: size)
    }
}

struct ToggleRow: View {
    let title: String
    var subtitle: String?
    @Binding var isOn: Bool

    var body: some View {
        SettingRow(title, subtitle: subtitle) { FrodoSwitch(isOn: $isOn) }
    }
}

struct FrodoSwitch: View {
    @Binding var isOn: Bool
    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        Button {
            withAnimation(Motion.standard) { isOn.toggle() }
        } label: {
            ZStack(alignment: isOn ? .trailing : .leading) {
                Capsule().fill(isOn ? Theme.accent : Theme.track).frame(width: 46, height: 28)
                Circle().fill(Color.white).frame(width: 22, height: 22).padding(3)
            }
            .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .opacity(isEnabled ? 1 : 0.4)
    }
}

struct FrodoCheckbox: View {
    let title: String
    @Binding var isOn: Bool

    init(_ title: String, isOn: Binding<Bool>) {
        self.title = title
        _isOn = isOn
    }

    var body: some View {
        Button {
            withAnimation(Motion.hover) { isOn.toggle() }
        } label: {
            HStack(spacing: 8) {
                ZStack {
                    RoundedRectangle(cornerRadius: Theme.Radius.kbd, style: .continuous).fill(isOn ? Theme.accent : Theme.control)
                        .overlay(RoundedRectangle(cornerRadius: Theme.Radius.kbd, style: .continuous).stroke(Theme.textSecondary.opacity(isOn ? 0 : 0.5), lineWidth: 1))
                    if isOn { Image(systemName: "checkmark").font(Theme.Font.label(.bold)).foregroundStyle(.white) }
                }
                .frame(width: 18, height: 18)
                Text(title).font(Theme.Font.body()).foregroundStyle(Theme.text)
                Spacer(minLength: 0)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

struct FrodoStepper: View {
    let title: String
    @Binding var value: Int
    let range: ClosedRange<Int>

    init(_ title: String, value: Binding<Int>, range: ClosedRange<Int>) {
        self.title = title
        _value = value
        self.range = range
    }

    var body: some View {
        HStack(spacing: 8) {
            Text(title).font(Theme.Font.body()).foregroundStyle(Theme.text)
            Spacer(minLength: 8)
            IconButton(icon: "minus", size: 26, iconSize: 10) { value = max(range.lowerBound, value - 1) }
            IconButton(icon: "plus", size: 26, iconSize: 10) { value = min(range.upperBound, value + 1) }
        }
    }
}

struct FrodoSlider: View {
    @Binding var value: Double

    var body: some View {
        GeometryReader { proxy in
            let width = max(1, proxy.size.width)
            let fraction = min(1, max(0, value / 100))
            ZStack(alignment: .leading) {
                Capsule().fill(Theme.track).frame(height: 6)
                Capsule().fill(Theme.accent).frame(width: max(6, width * fraction), height: 6)
                Circle().fill(Theme.text).frame(width: 18, height: 18).offset(x: max(0, min(width - 18, width * fraction - 9)))
            }
            .frame(maxHeight: .infinity)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0).onChanged { drag in
                    let ratio: Double = Double(drag.location.x) / Double(width)
                    value = Swift.min(100.0, Swift.max(0.0, ratio * 100.0))
                }
            )
        }
        .frame(height: 24)
    }
}

struct PositionPicker: View {
    @Binding var selection: IslandPosition

    private let rows: [VerticalAnchor] = [.top, .middle, .bottom]
    private let columns: [HorizontalAnchor] = [.leading, .center, .trailing]

    private func position(_ vertical: VerticalAnchor, _ horizontal: HorizontalAnchor) -> IslandPosition? {
        IslandPosition.allCases.first { $0.vertical == vertical && $0.horizontal == horizontal }
    }

    var body: some View {
        VStack(spacing: 4) {
            ForEach(rows.indices, id: \.self) { row in
                HStack(spacing: 4) {
                    ForEach(columns.indices, id: \.self) { column in
                        cell(position(rows[row], columns[column]))
                    }
                }
            }
        }
        .padding(6)
        .innerCard()
    }

    @ViewBuilder
    private func cell(_ target: IslandPosition?) -> some View {
        if let target {
            Button {
                withAnimation(Motion.hover) { selection = target }
            } label: {
                RoundedRectangle(cornerRadius: Theme.Radius.tile, style: .continuous)
                    .fill(selection == target ? Theme.accent : Theme.control)
                    .frame(width: 38, height: 24)
                    .overlay { if selection == target { Capsule().fill(Color.white).frame(width: 14, height: 5) } }
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help(target.label)
        } else {
            RoundedRectangle(cornerRadius: Theme.Radius.tile, style: .continuous).stroke(Theme.track, lineWidth: 1).frame(width: 38, height: 24)
        }
    }
}
