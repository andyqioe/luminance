import { app, BrowserWindow, shell } from "electron";
import { fileURLToPath } from "node:url";

const GALLERY_PATH = fileURLToPath(new URL("../dist-gallery/index.html", import.meta.url));
const TITLE_BAR_HEIGHT_PX = 52;

function open_window() {
  const gallery_window = new BrowserWindow({
    width: 1080,
    height: 720,
    minWidth: 640,
    minHeight: 480,
    titleBarStyle: "hidden",
    titleBarOverlay: { height: TITLE_BAR_HEIGHT_PX, color: "#00000000" },
  });
  gallery_window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });
  void gallery_window.loadFile(GALLERY_PATH);
}

app.on("window-all-closed", () => app.quit());
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) open_window();
});

// Do not use a top-level `await` here. Electron is ready only after this module has loaded.
void app.whenReady().then(open_window);
