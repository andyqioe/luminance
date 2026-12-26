import SwiftUI

extension View {
    /// Gives an app the colours and the type of Luminance. Put it on the root view.
    ///
    /// ```swift
    /// NotesView()
    ///     .background { Daylight() }
    ///     .use_luminance()
    /// ```
    ///
    /// The controls of the system, such as a switch or a slider, get the grey of Luminance.
    ///
    /// - Parameter design: One of the looks, or a design of your own.
    public func use_luminance(_ design: Design = .SUNSET) -> some View {
        modifier(AppLook()).environment(\.design, design)
    }

    /// Lets the wall show through the views of the system that have a background of their own.
    /// Put it on the content of each tab, on each page of a navigation stack, and on each list.
    public func show_wall() -> some View {
        scrollContentBackground(.hidden)
            #if os(iOS)
            .containerBackground(.clear, for: .navigation)
            .background { ClearParents() }
            #endif
    }
}

private struct AppLook: ViewModifier {
    @Environment(\.design) private var design
    @Environment(\.colorScheme) private var theme

    func body(content: Content) -> some View {
        content
            // Most text of an app is the name of a row or the label of a control. A paragraph has the style `BODY`.
            .set_type(.ROW)
            .toggleStyle(.luminance(.SWITCH))
            .tint(design[.LG_ON][theme].color)
            // The system makes its weaker greys from this one colour. A second colour here would fill its tracks and its steppers.
            #if os(macOS)
            .foregroundStyle(.token(.LG_FOREGROUND))
            #else
            // The tab bar of the system reads only a plain colour.
            .foregroundStyle(design[.LG_FOREGROUND][theme].color)
            #endif
    }
}

#if os(iOS)
/// A tab view of the system gives each tab a white or a black background, and has no value to change it.
private struct ClearParents: UIViewRepresentable {
    func makeUIView(context: Context) -> ClearParentsView { ClearParentsView() }
    func updateUIView(_ view: ClearParentsView, context: Context) {}
}

private final class ClearParentsView: UIView {
    override func didMoveToWindow() {
        super.didMoveToWindow()
        isUserInteractionEnabled = false
        let parents = sequence(first: self as UIView) { $0.superview }
        parents.filter { $0 !== window }.forEach { $0.backgroundColor = .clear }
    }
}
#endif
