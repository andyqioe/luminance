/** What a person can change in the light, and the colours of the spectrum. */

export type Rgb = [red: number, green: number, blue: number];

export interface DaylightOptics {
  /** The index of refraction of the glass. Window glass is 1.52, and diamond is 2.42. */
  index: number;
  /** How much the glass separates the colours of the light. 1 is window glass. */
  dispersion: number;
  /** The slope of the sunlight: px to the right and px down, for each px to the wall. */
  sun: [right: number, down: number];
  /** The strength of the pearl layer on the glass. 0 is plain glass. */
  pearl: number;
  /** The height of the waves on the water. 0 is still water. */
  flow: number;
  /** How much the light follows the strokes of the brush, from 0 to 1. */
  brush: number;
  /** How much of the sun the window frame stops, from 0 to 1. */
  shade: number;
}

export const DEFAULT_OPTICS: DaylightOptics = { index: 1.5, dispersion: 9, sun: [0.62, 0.74], pearl: 1, flow: 1, brush: 0.66, shade: 0.9 };

/** One slice of white light. */
export interface Band {
  wave_um: number;
  /** The colour that this slice adds. All slices together make white. */
  weight: Rgb;
}

interface Lobe {
  height: number;
  center: number;
  below: number;
  above: number;
}

const FIRST_WAVE_NM = 415;
const LAST_WAVE_NM = 655;

/** How the eye sees each wavelength: the CIE 1931 curves, as sums of bells (Wyman, Sloan and Shirley, 2013). */
const EYE_CURVES: Lobe[][] = [
  [
    { height: 1.056, center: 599.8, below: 37.9, above: 31 },
    { height: 0.362, center: 442, below: 16, above: 26.7 },
    { height: -0.065, center: 501.1, below: 20.4, above: 26.2 },
  ],
  [
    { height: 0.821, center: 568.8, below: 46.9, above: 40.5 },
    { height: 0.286, center: 530.9, below: 16.3, above: 31.1 },
  ],
  [
    { height: 1.217, center: 437, below: 11.8, above: 36 },
    { height: 0.681, center: 459, below: 26, above: 13.8 },
  ],
];

/** From the CIE curves to the red, green and blue of a screen. */
const SCREEN_ROWS: Rgb[] = [
  [3.2406, -1.5372, -0.4986],
  [-0.9689, 1.8758, 0.0415],
  [0.0557, -0.204, 1.057],
];

const sum_list = (numbers: number[]): number => numbers.reduce((sum, number) => sum + number, 0);

const measure_lobe = (wave_nm: number, { height, center, below, above }: Lobe): number =>
  height * Math.exp(-0.5 * ((wave_nm - center) / (wave_nm < center ? below : above)) ** 2);

const measure_eye = (wave_nm: number): number[] => EYE_CURVES.map((lobes) => sum_list(lobes.map((lobe) => measure_lobe(wave_nm, lobe))));

function find_color(wave_nm: number): Rgb {
  const eye = measure_eye(wave_nm);
  return SCREEN_ROWS.map((row) => sum_list(row.map((share, index) => share * (eye[index] ?? 0)))) as Rgb;
}

/** Cuts white light into slices of equal width, from violet to red. */
export function list_bands(count: number): Band[] {
  const step_nm = (LAST_WAVE_NM - FIRST_WAVE_NM) / (count - 1);
  const waves_nm = Array.from({ length: count }, (_, index) => FIRST_WAVE_NM + index * step_nm);
  const colors = waves_nm.map(find_color);
  const totals = [0, 1, 2].map((channel) => sum_list(colors.map((color) => color[channel] ?? 0)));
  return waves_nm.map((wave_nm, index) => ({
    wave_um: wave_nm / 1000,
    weight: (colors[index] ?? [0, 0, 0]).map((share, channel) => share / (totals[channel] ?? 1)) as Rgb,
  }));
}
