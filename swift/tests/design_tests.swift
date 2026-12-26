import SwiftUI
import Testing

@testable import luminance

@Suite struct DesignTests {
    @Test("Each token has a value")
    func fills_tokens() {
        #expect(Design.SUNSET.numbers.count == NumberToken.allCases.count)
        #expect(Design.SUNSET.colors.count == ColorToken.allCases.count)
        #expect(Design.SUNSET.types.count == TypeToken.allCases.count)
    }

    @Test("Reads a stylesheet of the web studio")
    func reads_styles() {
        let design = Design.SUNSET.apply_styles("""
            /* Made in the Luminance studio. */
            :root,
            [data-theme] {
              --daylight_flow: 0.8;
              --space-5: 24px;
              --edge_sun: 40%;
              --lg-blur: 9px;
              --type-body: 500 16px/24px var(--font-sans);
              --tracking-body: 0.02em;
            }

            :root,
            [data-theme="light"] {
              --lg-glass: rgb(10 20 30 / 0.5);
              --daylight_sky: hsl(210 100% 75%);
            }

            [data-theme="dark"] {
              --lg-glass: #102030;
            }
            """)
        #expect(design[.DAYLIGHT_FLOW] == 0.8)
        #expect(design[.SPACE_5] == 24)
        #expect(design[.EDGE_SUN] == 40)
        #expect(design[.BODY] == TypeStyle(size: 16, line_height: 24, weight: 500, tracking: 0.02))
        #expect(design[.LG_GLASS] == ThemeColor(light: Rgba(10, 20, 30, 0.5), dark: Rgba(16, 32, 48)))
        #expect(design[.DAYLIGHT_SKY].light == Rgba(128, 191, 255))
        #expect(design[.DAYLIGHT_SKY].dark == Design.SUNSET[.DAYLIGHT_SKY].dark)
    }

    @Test("Reads the rule for the dark theme of the system")
    func reads_dark() {
        let design = Design.SUNSET.apply_styles("@media (prefers-color-scheme: dark) {\n  :root:not([data-theme=\"light\"]) {\n    --lg-fill: #010203;\n  }\n}")
        #expect(design[.LG_FILL].dark == Rgba(1, 2, 3))
        #expect(design[.LG_FILL].light == Design.SUNSET[.LG_FILL].light)
    }

    @Test("A stylesheet gives the same design again", arguments: [Design.SUNSET, .PEARL, .BLOSSOM, .CITRUS])
    func writes_styles(look: Design) {
        var design = look
        design[.DAYLIGHT_FLOW] = 3.25
        design[.LG_ON].dark = Rgba(1, 2, 3, 0.25)
        design[.TITLE_SHEET].weight = 700
        design[.BODY].tracking = 0.03
        #expect(Design.SUNSET.apply_styles(design.write_styles()) == design)
    }

    @Test("A weight between two steps gives a font between them")
    func mixes_weights() {
        let widths = [300, 350, 400].map { weight in
            let font = TypeStyle(weight: weight).make_font(size: 40)
            return NSAttributedString(string: "Light on the water", attributes: [.font: font]).size().width
        }
        #expect(widths[0] < widths[1])
        #expect(widths[1] < widths[2])
    }

    @Test("The usual look needs no stylesheet")
    func skips_usual_look() {
        #expect(Design.SUNSET.write_styles().isEmpty)
    }

    @Test("The primary button has the grey, until it gets a colour of its own")
    func follows_grey() {
        var design = Design.SUNSET
        design[.LG_FILL].light = Rgba(1, 2, 3)
        #expect(design[.BUTTON_FILL].light == Rgba(1, 2, 3))

        design[.BUTTON_FILL].light = Rgba(4, 5, 6)
        design[.LG_FILL].light = Rgba(7, 8, 9)
        #expect(design[.BUTTON_FILL].light == Rgba(4, 5, 6))
    }
}
