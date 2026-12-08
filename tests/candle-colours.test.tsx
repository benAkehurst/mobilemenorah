import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  CANDLE_COLOURS,
  DEFAULT_NIGHT_COLOURS,
  colourForSlot,
  sharedColour,
  withNightColour,
} from "@/lib/candleColours";
import MenorahExperience from "@/components/menorah/MenorahExperience";

describe("candle colours", () => {
  it("has eight colours, one for each night", () => {
    expect(CANDLE_COLOURS).toHaveLength(8);
    expect(new Set(CANDLE_COLOURS.map((c) => c.id)).size).toBe(8);
  });

  it("gives every night a different colour by default", () => {
    expect(DEFAULT_NIGHT_COLOURS).toEqual(CANDLE_COLOURS.map((c) => c.id));
    expect(new Set(DEFAULT_NIGHT_COLOURS).size).toBe(8);
  });

  it("maps night 1 to the rightmost holder and night 8 to the leftmost", () => {
    expect(colourForSlot(DEFAULT_NIGHT_COLOURS, 7)).toBe("blue");
    expect(colourForSlot(DEFAULT_NIGHT_COLOURS, 6)).toBe("white");
    expect(colourForSlot(DEFAULT_NIGHT_COLOURS, 0)).toBe("teal");
  });

  it("recolours one night without touching the others", () => {
    const colours = withNightColour(DEFAULT_NIGHT_COLOURS, 3, "teal");
    expect(colours).toHaveLength(8);
    expect(colours[2]).toBe("teal");
    expect(colours.filter((_, i) => i !== 2)).toEqual(
      DEFAULT_NIGHT_COLOURS.filter((_, i) => i !== 2)
    );
  });

  it("reports a shared colour only when every night matches", () => {
    expect(sharedColour(DEFAULT_NIGHT_COLOURS)).toBeNull();
    expect(sharedColour(DEFAULT_NIGHT_COLOURS.map(() => "blue"))).toBe("blue");
  });
});

describe("<MenorahExperience /> candle colours", () => {
  const html = renderToStaticMarkup(<MenorahExperience />);

  it("offers a swatch per colour for all nights", () => {
    for (const colour of CANDLE_COLOURS) {
      expect(html).toContain(`aria-label="${colour.label} on every night"`);
    }
  });

  it("keeps the per-night palette behind a disclosure", () => {
    expect(html).toContain("Colour each night");
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('id="night-colours"');
  });
});
