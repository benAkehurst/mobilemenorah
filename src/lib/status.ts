/**
 * The personalised "tonight" line on the home screen.
 *
 * Hanukkah candles are lit after sundown, except on a Friday: Shabbat begins at
 * sundown, so the Hanukkah candles go on before sundown, ahead of the Shabbat
 * candles. The same exception applies to the first candle when it falls on a
 * Friday, which it does in 2026.
 */
import { formatLongDate, isShabbatEve, ordinal, type HanukkahStatus } from "./hanukkah";

/** What to do tonight, or when Hanukkah starts if it hasn't yet. */
export function describeStatus(status: HanukkahStatus): string {
  switch (status.kind) {
    case "night": {
      const when = isShabbatEve(status.evening)
        ? "before sundown, ahead of the Shabbat candles"
        : "after sundown";
      if (status.night === 1) return `Hanukkah begins tonight. Light the first candle ${when}.`;
      return `Tonight is the ${ordinal(status.night)} night: light ${
        status.night
      } candles and the shamash ${when}.`;
    }
    case "lastDay":
      return "Today is the eighth and final day of Hanukkah. It ends at nightfall.";
    case "upcoming": {
      const friday = isShabbatEve(status.dates.firstCandle);
      if (status.daysUntil === 1) {
        const when = friday ? " Light it before sundown, ahead of the Shabbat candles." : "";
        return `Hanukkah begins tomorrow evening, ${formatLongDate(status.dates.firstCandle)}.${when}`;
      }
      return `Hanukkah begins in ${status.daysUntil} days, ${
        friday ? "before sundown" : "at sundown"
      } on ${formatLongDate(status.dates.firstCandle)}.`;
    }
  }
}
