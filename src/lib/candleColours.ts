/**
 * Candle colours and how they are assigned to nights.
 *
 * Every night can have its own candle colour, so the eighth night can light
 * eight different candles. Candles fill the menorah from the right, so night n
 * sits in the menorah slot numbered `NIGHTS.length - n`.
 */

// Full class names are listed literally so Tailwind can find them at build time.
// Colours are tokens from src/app/tokens.css.
export const CANDLE_COLOURS = [
  { id: "blue", label: "Blue", className: "bg-candle-blue" },
  { id: "white", label: "White", className: "bg-candle-white" },
  { id: "red", label: "Red", className: "bg-candle-red" },
  { id: "green", label: "Green", className: "bg-candle-green" },
  { id: "yellow", label: "Yellow", className: "bg-candle-yellow" },
  { id: "purple", label: "Purple", className: "bg-candle-purple" },
  { id: "orange", label: "Orange", className: "bg-candle-orange" },
  { id: "teal", label: "Teal", className: "bg-candle-teal" },
] as const;

export type ColourId = (typeof CANDLE_COLOURS)[number]["id"];

export const COLOUR_CLASS = Object.fromEntries(
  CANDLE_COLOURS.map((c) => [c.id, c.className])
) as Record<ColourId, string>;

export const NIGHTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

/** A colour for each night; index 0 is night 1. */
export type NightColours = readonly ColourId[];

/**
 * The default is one colour per night, in palette order, so night 8 lights
 * eight different candles: the way many families set up the menorah.
 */
export const DEFAULT_NIGHT_COLOURS: NightColours = CANDLE_COLOURS.map((c) => c.id);

/** Colour of the candle in a menorah slot (0-7, left to right). */
export function colourForSlot(nightColours: NightColours, slot: number): ColourId {
  return nightColours[NIGHTS.length - 1 - slot];
}

/** The colour every night shares, or `null` when the nights differ. */
export function sharedColour(nightColours: NightColours): ColourId | null {
  const first = nightColours[0];
  return nightColours.every((colour) => colour === first) ? first : null;
}

/** Recolour one night, leaving the others alone. */
export function withNightColour(nightColours: NightColours, night: number, colour: ColourId): NightColours {
  return nightColours.map((current, i) => (i === night - 1 ? colour : current));
}
