import SwiftUI
import luminance

struct AuraExample: View {
    @State private var state = AuraState.LISTENING
    @State private var level = _QUIET_LEVEL
    @Environment(\.design) private var design

    var body: some View {
        VStack(spacing: 32) {
            HStack {
                Text(_prompt).add_shimmer(state == .THINKING)
                Spacer()
                Image(systemName: "mic")
            }
            .padding(.horizontal, design[.SPACE_5])
            .frame(height: 56)
            .add_glass(.CLEAR, corner: 28)
            .add_aura(state, level: level, corner: 28)
            .task(id: state) { await _speak() }

            SegmentedControl("State", selection: $state, choices: _STATES)
        }
    }

    private var _prompt: String {
        switch state {
        case .IDLE: "Ask anything"
        case .LISTENING: "Listening…"
        case .THINKING: "Thinking…"
        }
    }

    /// An app uses its microphone here.
    private func _speak() async {
        let start = Date.now
        while state == .LISTENING, !Task.isCancelled {
            level = _find_level(at: Date.now.timeIntervalSince(start))
            try? await Task.sleep(for: .milliseconds(50))
        }
    }
}

private let _STATES = [Choice(AuraState.IDLE, "Idle"), Choice(.LISTENING, "Listening"), Choice(.THINKING, "Thinking")]
private let _QUIET_LEVEL = 0.08

/// The loudness of a person who speaks: short sounds, in sentences with a pause between them.
private func _find_level(at time_s: Double) -> Double {
    let sentence = max(0, sin(time_s * 1.1) + 0.45) / 1.45
    let sound = 0.55 + 0.45 * sin(time_s * 9.5) * sin(time_s * 4.3 + 1)
    return _QUIET_LEVEL + (1 - _QUIET_LEVEL) * sentence * sound
}

#Preview {
    AuraExample().padding(40).background { Daylight() }.use_luminance()
}
