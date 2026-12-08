import { describe, expect, it } from "vitest";
import { howToSteps } from "@/lib/content";
import {
  addDays,
  describeHanukkah,
  formatLongDate,
  getHanukkahDates,
  getHanukkahStatus,
  isShabbatEve,
} from "@/lib/hanukkah";
import { describeStatus } from "@/lib/status";

describe("Shabbat eve", () => {
  it("recognises Friday evenings only", () => {
    expect(isShabbatEve("2026-12-04")).toBe(true); // Friday
    expect(isShabbatEve("2026-12-05")).toBe(false); // Saturday
    expect(isShabbatEve("2026-12-03")).toBe(false); // Thursday
  });
});

describe("describeHanukkah", () => {
  it("says the first candle comes before sundown when it falls on a Friday", () => {
    const dates = getHanukkahDates(2026);
    expect(isShabbatEve(dates.firstCandle)).toBe(true);
    expect(describeHanukkah(dates)).toContain(
      "Hanukkah 2026 begins before sundown on Friday 4 December 2026"
    );
  });

  it("says sundown for a year whose first candle is not a Friday", () => {
    const year = [2027, 2028, 2029, 2030].find((y) => !isShabbatEve(getHanukkahDates(y).firstCandle))!;
    const dates = getHanukkahDates(year);
    expect(describeHanukkah(dates)).toContain(`begins at sundown on ${formatLongDate(dates.firstCandle)}`);
  });
});

describe("describeStatus", () => {
  it("lights before sundown on a Friday night, including the first night", () => {
    expect(describeStatus(getHanukkahStatus("2026-12-04"))).toBe(
      "Hanukkah begins tonight. Light the first candle before sundown, ahead of the Shabbat candles."
    );
    // The eighth night of 2026 is also a Friday.
    expect(describeStatus(getHanukkahStatus("2026-12-11"))).toBe(
      "Tonight is the eighth night: light 8 candles and the shamash before sundown, ahead of the Shabbat candles."
    );
  });

  it("keeps after sundown on every other night", () => {
    expect(describeStatus(getHanukkahStatus("2026-12-05"))).toBe(
      "Tonight is the second night: light 2 candles and the shamash after sundown."
    );
  });

  it("warns about the early lighting when Hanukkah starts on a Friday", () => {
    const eve = addDays(getHanukkahDates(2026).firstCandle, -1);
    const soon = getHanukkahStatus(eve);
    expect(soon.kind).toBe("upcoming");
    expect(describeStatus(soon)).toContain(
      "Light it before sundown, ahead of the Shabbat candles."
    );
  });

  it("gives the Friday start time when Hanukkah is further off", () => {
    expect(describeStatus(getHanukkahStatus("2026-11-27"))).toBe(
      "Hanukkah begins in 7 days, before sundown on Friday 4 December 2026."
    );
  });
});

describe("how-to copy", () => {
  it("mentions the Friday exception when lighting the shamash", () => {
    const step = howToSteps.find((s) => s.name === "Light the shamash")!;
    expect(step.text).toContain("before sundown");
    expect(step.text).toContain("Shabbat");
  });
});
