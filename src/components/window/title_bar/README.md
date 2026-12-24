Replaces the native title bar of an Electron window with a toolbar.

This component is an addition to Glisse. It adds three things to `Toolbar`:

- A person can drag the bar to move the window. The buttons and fields in the bar still work.
- The bar keeps clear of the native window buttons on macOS, Windows and Linux.
- In a browser, the bar is a normal toolbar with the full width.

## Use

- Use one title bar in each window. Put it at the top, across the full width.
- Set `titleBarStyle: "hidden"` and `titleBarOverlay` on the `BrowserWindow`. See `electron/main.js`.
- Put only the primary actions in the bar. Keep an empty area that a person can drag.

## Supply

- An `aria-label`, and the `items` of a `Toolbar`.

## Props

It accepts all props of `Toolbar`.
