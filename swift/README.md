# Luminance for SwiftUI

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="pictures/phone_dark.webp">
  <img alt="The gallery on an iPhone: grey glass controls on a painted wall at sunset, the light around a field that listens, and the studio." src="pictures/phone_light.webp">
</picture>

This is Luminance for apps on iPhone, iPad and Mac. It has the same tokens, the same painted wall and the same light as the web version. The glass is the Liquid Glass of the system.

It needs iOS 26 or macOS 26, or a later version.

## Start

1. Get the compiler for the shaders of the wall. Xcode does not install it by itself. In Xcode, select **Xcode > Settings > Components**, and get **Metal Toolchain**.
2. Select **File > Add Package Dependencies…**
3. Enter `https://github.com/andyqioe/luminance`, and select the branch `main`.
4. Put the wall behind your app, and give the app the look:

```swift
import luminance
import SwiftUI

@main
struct NotesApp: App {
    var body: some Scene {
        WindowGroup {
            NotesView()
                .background { Daylight() }
                .use_luminance()
        }
    }
}
```

A tab view, a navigation stack and a list of the system have a background of their own. `show_wall()` makes it clear. Put it on the content of each tab, on each page and on each list:

```swift
TabView {
    Tab("Notes", systemImage: "note.text") { NotesList().show_wall() }
}
```

On a Mac, also set the accent colour of the app to the value of `lg-fill`. The sidebar of the system uses it for the selected row.

## See it

Open `swift/gallery/gallery.xcodeproj` and run it. The gallery has four pages:

- **Overview**: the parts together.
- **Components**: each component, with its example and its code.
- **Tokens**: the value of each token.
- **Studio**: a slider or a colour for each token. While you move a slider, the page goes away and you see the wall.

To run it on your iPhone, select your team in **Signing & Capabilities**.

## Components

The kit draws only what the system does not have. All other controls are the controls of the system, with the grey of Luminance. The [guidelines of the web version](../src/components) tell when to use each component.

| Component | In SwiftUI | Drawn by |
| --- | --- | --- |
| Daylight | `.background { Daylight() }` | Kit |
| Fluid | `Fluid { Button("Share") { } }` | Kit |
| Glass | `.add_glass()`, `.add_glass(.CLEAR, corner: 28)` | Kit, on the glass of the system |
| Button | `.buttonStyle(.luminance)`, `.buttonStyle(.luminance(.FILLED))` | Kit |
| ContextMenu, Menu | `.contextMenu { }`, `Menu("More") { }` | System |
| Checkbox | `.toggleStyle(.luminance(.CHECKBOX))` | Kit |
| Combobox | `Combobox("City", selection: $city, choices: cities)` | Kit |
| RadioGroup | `RadioGroup("Pages", selection: $pages, choices: pages)` | Kit |
| SegmentedControl | `SegmentedControl("Range", selection: $range, choices: ranges)` | Kit |
| Select | `Select("Appearance", selection: $theme, choices: themes)` | Kit, with the menu of the system |
| Switch | `Toggle("Open at login", isOn: $is_on)` | System |
| Slider | `Slider(value: $volume)` | System |
| Stepper | `Stepper("Copies", value: $copy_count, in: 1...99)` | System |
| Input | `Input("Email", text: $email, icon: "envelope")` | Kit |
| SearchField | `SearchField("Search notes", text: $query)`, or `.searchable(text: $query)` in a toolbar | Kit, or system |
| ScrollArea | `ScrollView`, with `.scrollEdgeEffectStyle(.soft, for: .top)` | System |
| Sidebar, TabBar | `TabView { }.tabViewStyle(.sidebarAdaptable)` | System |
| Toolbar, TitleBar | `.toolbar { }` | System |
| Dialog | `.alert("Delete “Notes”?", isPresented: $is_asking) { }` | System |
| Modal, Sheet | `.sheet(isPresented: $is_open) { }` | System |
| Aura | `.add_aura(.LISTENING, level: level, corner: 28)` | Kit |
| Progress, Spinner | `ProgressView(value: 0.4)`, `ProgressView()` | System |

Some notes:

- **Size.** `controlSize` gives a control its height: 28, 32 or 40 pt. A finger needs more room than a pointer, so the usual height is 40 pt on an iPhone and 32 pt on a Mac.
- **Delete.** The role `.destructive` gives a button its red glass.
- **Glass on glass.** A control in a pane of `add_glass` has a plain fill. Glass on glass has nothing to bend.
- **Text.** `.set_type(.TITLE_CARD)` gives text a style of the design system, and `.foregroundStyle(.token(.LG_MUTED))` a colour. Without a style, text has `ROW`, so give `BODY` to a paragraph. The text follows the settings of the system for its size and for bold text.
- **Text on the wall.** The wall is darker than glass in the light theme. Give small text directly on it the colour `WALL_TEXT`.
- **Titles.** The system draws the title of a navigation bar in black or in white. To give it the soft grey of the other text, write the title at the top of the page, and remove the one in the bar with `.toolbar(removing: .title)`. The gallery does this. The tab bar stays as the system draws it.

## Make it yours

A design is a set of values for the tokens. The usual one is the sunset. `PEARL`, `BLOSSOM` and `CITRUS` are ready too:

```swift
NotesView().use_luminance(.PEARL)
```

Change one token for the full app, or for one part of it:

```swift
var design = Design.SUNSET
design[.DAYLIGHT_FLOW] = 0.8
design[.LG_GLASS].dark = Rgba(90, 88, 86, 0.4)

NotesView().use_luminance(design)
PromptField().set_token(.AURA_VOICE_SIZE, to: 20)
```

A design of the studio also works here, from the web studio and from the one in this gallery. Press **Copy styles**, save the text as `look.css` in your app, and read it:

```swift
let url = Bundle.main.url(forResource: "look", withExtension: "css")!
let design = Design.SUNSET.apply_styles(try String(contentsOf: url, encoding: .utf8))
```

The names of the tokens are the same as in the web version: `daylight_flow` is `.DAYLIGHT_FLOW`, and `lg-fill` is `.LG_FILL`. The system makes the glass, so the tokens for its blur, its bend and its lens are only in the web version. In a stylesheet they change nothing here.

## Behaviour

- **Less motion.** The water and the drops stand still, and the light of an aura does not run.
- **Less transparency.** Cards and fields get an almost solid surface.
- **Low power mode.** The water stands still.
- **In the background.** The wall stops, and uses nothing.
- **A slow device.** When the graphics processor is too slow for the wall, the wall gets fewer pixels.

## Structure

```text
Package.swift                    in the root, because Xcode looks for it there
swift/
  kit/
    components/<group>/<component>/
    shared/                      what more than one component uses
    tokens/
      tokens.swift               made from src/tokens by `npm run tokens`
      look_css.swift             reads and writes a design as a stylesheet
  tests/
  gallery/                       the app that shows the kit
```

To change a token in the system, edit `src/tokens/tokens.json` and run `npm run tokens`. The web version and the kit then get the new value.

## Decisions

- **The glass of the system.** A view of an app cannot read what is behind it, so only the system can make glass that bends all content. The kit adds the tint, the split light at the edge and the orange corner.
- **Clear glass with a tint on it.** The regular glass of the system is almost opaque on this wall. The clear one looks like the web version, and the tint keeps text easy to read.
- **Metal for the wall.** The shaders are the same as in the web version, step by step. A test paints the wall, so a person can compare the two pictures.
- **Names.** All names are in `snake_case`, with constants and enum members in `UPPER_SNAKE_CASE`, as in the rest of this repository. Names that SwiftUI needs, such as `body`, keep their form.
