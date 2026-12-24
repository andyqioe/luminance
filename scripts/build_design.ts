import { build, type BuildOptions, type Plugin } from "esbuild";
import { execFileSync } from "node:child_process";
import { cpSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { capitalize, parse_example, sort_entries, type CatalogEntry } from "../design/catalog.ts";
import tokens from "../src/tokens/tokens.json" with { type: "json" };

/**
 * Makes the files of the Design System page in `dist-design/project`.
 * The page loads React as a global, and then `components/bundle.js` as `window.Luminance`.
 */

const NAMESPACE = "Luminance";
const PROJECT_DIR = "dist-design/project";
const DEFAULT_HEIGHT_PX = 220;

/** The example of Daylight moves. The others get one still picture of its light, because the page shows all of them. */
const LIVE_PREVIEW = "daylight";

/** The components that need more height than the default. */
const PREVIEW_HEIGHTS_PX: Record<string, number> = {
  aura: 280,
  daylight: 470,
  fluid: 320,
  glass: 260,
  combobox: 340,
  context_menu: 320,
  dialog: 320,
  input: 280,
  menu: 240,
  modal: 400,
  scroll_area: 330,
  sheet: 320,
  sidebar: 360,
};

const JSX_RUNTIME = `
  const { createElement, Fragment } = window.React;
  const jsx = (type, props, key) => createElement(type, key === undefined ? props : { ...props, key });
  module.exports = { Fragment, jsx, jsxs: jsx };
`;

/** The source for each import that the page gives as a global. */
const GLOBAL_MODULES: Record<string, string> = {
  react: "module.exports = window.React;",
  "react-dom": "module.exports = window.ReactDOM;",
  "react/jsx-runtime": JSX_RUNTIME,
  luminance: `module.exports = window.${NAMESPACE};`,
};

const page_globals: Plugin = {
  name: "page_globals",
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /^(react|react-dom|react\/jsx-runtime|luminance)$/ }, ({ path }) => ({ path, namespace: "page_globals" }));
    onLoad({ filter: /.*/, namespace: "page_globals" }, ({ path }) => ({ contents: GLOBAL_MODULES[path], loader: "js" }));
  },
};

async function bundle_text(options: BuildOptions): Promise<string> {
  const { outputFiles = [] } = await build({
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    target: "chrome120",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".webp": "dataurl" },
    plugins: [page_globals],
    ...options,
  });
  const text = outputFiles[0]?.text;
  if (text === undefined) throw new Error("esbuild gave no output.");
  return text;
}

function write_file(path: string, text: string): void {
  const target_path = join(PROJECT_DIR, path);
  mkdirSync(dirname(target_path), { recursive: true });
  writeFileSync(target_path, text);
}

async function write_bundle(entries: CatalogEntry[]): Promise<void> {
  const header = { format: 4, namespace: NAMESPACE, components: entries.map(({ export_name }) => ({ name: export_name })) };
  const license = readFileSync("node_modules/glisse/LICENSE", "utf8");
  const script = await bundle_text({
    entryPoints: ["src/index.ts"],
    globalName: NAMESPACE,
    banner: { js: `/* @ds-bundle: ${JSON.stringify(header)} */\n/* Contains Glisse.\n${license}*/` },
  });
  const styles = await bundle_text({
    stdin: {
      contents: '@import "./src/components/components.css"; @import "./design/example.css";',
      loader: "css",
      resolveDir: ".",
    },
  });
  write_file("components/bundle.js", script);
  write_file("components/bundle.css", styles);
}

function write_types(): void {
  const glisse_types = readFileSync("node_modules/glisse/dist/index.d.ts", "utf8");
  const own_types = `
type TitleBarProps = ToolbarProps;
export declare function TitleBar(props: TitleBarProps): ReactElement;

export declare enum AuraState {
  IDLE = "idle",
  LISTENING = "listening",
  THINKING = "thinking",
}
interface AuraProps extends HTMLAttributes<HTMLDivElement> {
  /** The corner of the glass in px. The light follows it. */
  radius: number;
  state?: AuraState;
  /** The loudness of the voice, from 0 to 1. */
  level?: number;
}
export declare function Aura(props: AuraProps): ReactElement;

type FluidProps = HTMLAttributes<HTMLDivElement>;
export declare function Fluid(props: FluidProps): ReactElement;

export declare enum DaylightMood {
  PEARL = "pearl",
  BLOSSOM = "blossom",
  CITRUS = "citrus",
}
interface DaylightOptics {
  /** The index of refraction of the glass. */
  index: number;
  /** The colour split. 1 is window glass. */
  dispersion: number;
  /** The slope of the light: px to the right and px down, for each px to the wall. */
  sun: [right: number, down: number];
  /** The strength of the pearl layer on the glass. */
  pearl: number;
  /** The height of the waves on the water. 0 is still water. */
  flow: number;
  /** How much the light follows the strokes of the brush, from 0 to 1. */
  brush: number;
  /** How much of the sun the window frame stops, from 0 to 1. */
  shade: number;
}
interface DaylightProps extends HTMLAttributes<HTMLDivElement> {
  /** The colours of the wall behind the glass. */
  mood?: DaylightMood;
  /** Changes to the light. The other values keep their defaults. */
  optics?: Partial<DaylightOptics>;
  /** Makes one picture, and a new one only after a change of the page. Between them, the graphics processor is free. */
  is_still?: boolean;
}
export declare function Daylight(props: DaylightProps): ReactElement;
`;
  write_file("components/index.d.ts", `${glisse_types}\n${own_types}`);
}

async function write_component({ group, name, export_name }: CatalogEntry): Promise<void> {
  const source_dir = `src/components/${group}/${name}`;
  const script = await bundle_text({
    stdin: {
      contents: `
        import { createElement } from "react";
        import { createRoot } from "react-dom";
        import { Daylight } from "luminance";
        import Example from "./${source_dir}/example";
        const example = createElement(Example, { starts_open: true });
        const stage = createElement(Daylight, { className: "preview", is_still: ${name !== LIVE_PREVIEW} }, example);
        createRoot(document.getElementById("root")).render(stage);
      `,
      loader: "tsx",
      resolveDir: ".",
    },
  });
  const height_px = PREVIEW_HEIGHTS_PX[name] ?? DEFAULT_HEIGHT_PX;
  const preview = readFileSync("design/preview.html", "utf8")
    .replace("{{group}}", capitalize(group))
    .replace("{{height}}", String(height_px))
    .replace("{{script}}", () => script.trim());
  write_file(`components/${export_name}/preview.html`, preview);
  write_file(`components/${export_name}/README.md`, readFileSync(`${source_dir}/README.md`, "utf8"));
}

/** The cover shows two pictures. The page needs them in the file itself. */
function write_cover(): void {
  const read_picture = (theme: string): string => `data:image/webp;base64,${readFileSync(`design/cover/${theme}.webp`, "base64")}`;
  const cover = readFileSync("design/cover.html", "utf8").replace("{{day}}", read_picture("day")).replace("{{night}}", read_picture("night"));
  write_file("components/Cover/preview.html", cover);
}

function write_tokens(): void {
  const commit_id = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
  const meta = { source: "github", repo: "andyqioe/luminance", ref: `main@${commit_id}`, paths: { tokens: ["src/tokens/tokens.json"] } };
  write_file("tokens.json", JSON.stringify({ ...tokens, meta }, null, 2));
}

rmSync(PROJECT_DIR, { recursive: true, force: true });
const entries = sort_entries(globSync("src/components/*/*/example.tsx").map((path) => parse_example(path.replaceAll("\\", "/"))));

write_tokens();
write_types();
write_file("README.md", readFileSync("design/brand_book.md", "utf8"));
write_cover();
await write_bundle(entries);
await Promise.all(entries.map(write_component));
cpSync("design/backdrops", join(PROJECT_DIR, "assets/Backdrops"), { recursive: true });
