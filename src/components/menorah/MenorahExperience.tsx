"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Draggable, { type DraggableData, type DraggableEvent } from "react-draggable";
import { useToday } from "@/hooks/useToday";
import {
  CANDLE_COLOURS,
  COLOUR_CLASS,
  DEFAULT_NIGHT_COLOURS,
  NIGHTS,
  colourForSlot,
  sharedColour,
  withNightColour,
  type ColourId,
} from "@/lib/candleColours";
import { getHanukkahStatus } from "@/lib/hanukkah";

/** Holder positions left to right; the shamash sits in the middle. */
const LEFT_SLOTS = [0, 1, 2, 3];
const RIGHT_SLOTS = [4, 5, 6, 7];
/** Extra hit area (px) around a wick, so lighting is easy on touch screens. */
const WICK_PADDING = 14;
/**
 * Hanukkah lights should burn for at least half an hour, so each candle burns
 * down over 30 minutes from the moment it's lit.
 */
const BURN_MS = 30 * 60 * 1000;
/** Share of the candle left in the holder once it has burned down. */
const STUB = 0.12;
/** How often the burn re-renders. Heights change by under a pixel per tick. */
const TICK_MS = 1000;

/** Current time. Only called from event handlers (taps, drags, the tick), never during render. */
function timestamp() {
  return Date.now();
}

/** Share of the candle still unburned (1 = new, 0 = burned down). */
function unburned(litAt: number | undefined | null, now: number) {
  if (litAt == null) return 1;
  return Math.max(0, 1 - (now - litAt) / BURN_MS);
}

/** Candle height as a share of a new candle, never shorter than the stub. */
function burnHeight(left: number) {
  return STUB + (1 - STUB) * left;
}

const metal = "bg-gradient-to-b from-brass to-brass-shade";
const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function Flame({ lit }: { lit: boolean }) {
  return (
    <span className="flex h-7 items-end justify-center sm:h-9" aria-hidden="true">
      {lit && (
        <span className="block h-5 w-3 origin-bottom rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-gradient-to-t from-flame-edge via-flame to-flame-core shadow-flame motion-safe:animate-flicker sm:h-7 sm:w-4" />
      )}
    </span>
  );
}

function Cup() {
  return <span className={`block h-3 w-6 rounded-b-lg sm:h-4 sm:w-8 ${metal}`} aria-hidden="true" />;
}

export default function MenorahExperience() {
  const today = useToday();
  const status = today ? getHanukkahStatus(today) : null;
  const tonight = status?.kind === "night" ? status.night : null;

  const [selectedNight, setSelectedNight] = useState<number | null>(null);
  const night = selectedNight ?? tonight ?? 1;

  const [nightColours, setNightColours] = useState<readonly ColourId[]>(DEFAULT_NIGHT_COLOURS);
  /** Whether the per-night palette is open. */
  const [pickingColours, setPickingColours] = useState(false);
  /** When each candle (by slot) was lit. Lit candles keep their entry after burning down. */
  const [litAt, setLitAt] = useState<ReadonlyMap<number, number>>(() => new Map());
  const [shamashLitAt, setShamashLitAt] = useState<number | null>(null);
  /** The clock the burn is measured against; ticks only while something burns. */
  const [now, setNow] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const shamashRef = useRef<HTMLDivElement>(null);
  const shamashFlameRef = useRef<HTMLSpanElement>(null);
  const movedRef = useRef(false);

  /** The colour every night shares, or null while the nights differ. */
  const everyNightColour = sharedColour(nightColours);
  // Candles fill the holders from right to left: night 3 uses slots 5, 6 and 7.
  const hasCandle = (slot: number) => slot >= 8 - night;
  const litSlots = [...litAt.keys()].filter(hasCandle);
  const litCount = litSlots.length;
  const shamashLit = shamashLitAt !== null;
  const shamashBurning = shamashLit && unburned(shamashLitAt, now) > 0;
  const candleBurning = (slot: number) => litAt.has(slot) && unburned(litAt.get(slot), now) > 0;
  const anyBurning = shamashBurning || litSlots.some(candleBurning);
  const allLit = shamashLit && litCount === night;
  const allBurnedDown = allLit && !anyBurning;

  // Tick the clock while any flame is burning; stop once everything is out.
  useEffect(() => {
    if (!anyBurning) return;
    const id = window.setInterval(() => setNow(timestamp()), TICK_MS);
    return () => window.clearInterval(id);
  }, [anyBurning]);

  function resetCandles() {
    // Blowing out (or changing night) puts new candles in the menorah.
    setLitAt(new Map());
    setShamashLitAt(null);
    setHint(null);
    setDragPosition({ x: 0, y: 0 });
  }

  function chooseNight(n: number) {
    setSelectedNight(n);
    resetCandles();
  }

  function chooseNightColour(n: number, colour: ColourId) {
    setNightColours((prev) => withNightColour(prev, n, colour));
  }

  function chooseEveryNightColour(colour: ColourId) {
    setNightColours(NIGHTS.map(() => colour));
  }

  function lightShamash() {
    // A shamash that has burned down can't be relit; new candles come from a reset.
    if (shamashLit) return;
    const t = timestamp();
    setShamashLitAt(t);
    setNow(t);
    setHint(null);
  }

  function lightCandle(slot: number) {
    if (!hasCandle(slot) || litAt.has(slot)) return;
    if (!shamashBurning) {
      setHint(
        shamashLit
          ? "The shamash has burned down. Blow out the candles to start again."
          : "Light the shamash first, then use it to light the candles."
      );
      return;
    }
    const t = timestamp();
    // Functional update: a single drag can pass over the same wick many times.
    setLitAt((prev) => (prev.has(slot) ? prev : new Map(prev).set(slot, t)));
    setNow(t);
  }

  function lightCandlesUnderShamash() {
    const flame = shamashFlameRef.current;
    const stage = stageRef.current;
    if (!flame || !stage || !shamashBurning) return;
    const tip = flame.getBoundingClientRect();
    stage.querySelectorAll<HTMLElement>("[data-wick]").forEach((wick) => {
      const r = wick.getBoundingClientRect();
      if (
        tip.left < r.right + WICK_PADDING &&
        tip.right > r.left - WICK_PADDING &&
        tip.top < r.bottom + WICK_PADDING &&
        tip.bottom > r.top - WICK_PADDING
      ) {
        lightCandle(Number(wick.dataset.wick));
      }
    });
  }

  function handleDragStart() {
    movedRef.current = false;
    setDragging(true);
  }

  function handleDrag(_e: DraggableEvent, data: DraggableData) {
    if (Math.abs(data.x) + Math.abs(data.y) > 4) movedRef.current = true;
    setDragPosition({ x: data.x, y: data.y });
    lightCandlesUnderShamash();
  }

  function handleDragStop() {
    setDragging(false);
    if (!movedRef.current) {
      // A tap or click without movement lights the shamash.
      lightShamash();
    } else {
      lightCandlesUnderShamash();
    }
    // The shamash always returns to its own holder.
    setDragPosition({ x: 0, y: 0 });
  }

  function handleShamashClick(e: MouseEvent<HTMLButtonElement>) {
    // Pointer taps are handled in handleDragStop. `detail === 0` means the
    // click came from the keyboard (Enter or Space).
    if (e.detail === 0) lightShamash();
  }

  let message: string;
  if (hint) message = hint;
  else if (allBurnedDown)
    message = `The ${night === 1 ? "candle has" : "candles have"} burned down. Chag sameach!`;
  else if (allLit)
    message = `All ${night} ${night === 1 ? "candle is" : "candles are"} lit. Chag sameach!`;
  else if (!shamashLit) message = "Tap the shamash, the raised middle candle, to light it.";
  else if (!shamashBurning)
    message = "The shamash has burned down. Blow out the candles to start again.";
  else message = "Now drag its flame over each wick, or tap the candles – newest (left) first.";

  function renderCandleSlot(slot: number) {
    const present = hasCandle(slot);
    const wasLit = litAt.has(slot);
    const isBurning = candleBurning(slot);
    const burnedDown = wasLit && !isBurning;
    const candleNumber = 8 - slot; // Counted from the right, the order candles are added.
    return (
      <div key={slot} className="flex flex-col items-center justify-end">
        {present && (
          <button
            type="button"
            onClick={() => lightCandle(slot)}
            aria-pressed={wasLit}
            aria-label={`Candle ${candleNumber}${burnedDown ? ", burned down" : isBurning ? ", lit" : ""}`}
            className={`flex flex-col items-center rounded-md px-1 ${focusRing}`}
          >
            <Flame lit={isBurning} />
            <span
              data-wick={slot}
              className={`block h-2 w-0.5 ${burnedDown ? "bg-night-rule" : "bg-wick"}`}
              aria-hidden="true"
            />
            <span
              className={`block w-3 rounded-t-sm transition-colors duration-150 ease-out [--candle-h:3rem] sm:w-4 sm:[--candle-h:5rem] ${COLOUR_CLASS[colourForSlot(nightColours, slot)]}`}
              style={{ height: `calc(var(--candle-h) * ${burnHeight(unburned(litAt.get(slot), now))})` }}
              aria-hidden="true"
            />
          </button>
        )}
        <Cup />
      </div>
    );
  }

  return (
    <section aria-labelledby="menorah-heading" className="w-full">
      <h2 id="menorah-heading" className="sr-only">
        Interactive menorah
      </h2>

      <div id="menorah-stage" ref={stageRef} className="relative mx-auto w-full max-w-xl select-none pt-6">
        <div className="grid grid-cols-9 items-end gap-0.5 sm:gap-2">
          {LEFT_SLOTS.map(renderCandleSlot)}

          <div className="flex flex-col items-center justify-end">
            <Draggable
              nodeRef={shamashRef}
              bounds="#menorah-stage"
              position={dragPosition}
              onStart={handleDragStart}
              onDrag={handleDrag}
              onStop={handleDragStop}
            >
              <div
                ref={shamashRef}
                className={`relative z-20 touch-none ${
                  dragging ? "cursor-grabbing" : "cursor-grab transition-transform duration-[320ms] ease-out"
                }`}
              >
                <button
                  type="button"
                  onClick={handleShamashClick}
                  aria-pressed={shamashLit}
                  aria-label={
                    shamashBurning
                      ? "Shamash, lit. Drag it over the candles to light them."
                      : shamashLit
                        ? "Shamash, burned down."
                        : "Shamash. Press to light it."
                  }
                  className={`flex flex-col items-center rounded-md px-1 ${focusRing}`}
                >
                  <span ref={shamashFlameRef}>
                    <Flame lit={shamashBurning} />
                  </span>
                  <span
                    className={`block h-2 w-0.5 ${shamashLit && !shamashBurning ? "bg-night-rule" : "bg-wick"}`}
                    aria-hidden="true"
                  />
                  <span
                    className="block w-3.5 rounded-t-sm bg-shamash [--candle-h:3.5rem] sm:w-5 sm:[--candle-h:6rem]"
                    style={{ height: `calc(var(--candle-h) * ${burnHeight(unburned(shamashLitAt, now))})` }}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </Draggable>
            <Cup />
            {/* Riser that lifts the shamash above the other candles. */}
            <span className={`block h-6 w-2 sm:h-8 sm:w-3 ${metal}`} aria-hidden="true" />
          </div>

          {RIGHT_SLOTS.map(renderCandleSlot)}
        </div>

        {/* Branch bar, stem and base */}
        <div className={`h-2.5 rounded-full ${metal}`} aria-hidden="true" />
        <div className={`mx-auto h-14 w-3 sm:h-20 sm:w-4 ${metal}`} aria-hidden="true" />
        <div className={`mx-auto h-4 w-36 rounded-b-md rounded-t-2xl sm:w-52 ${metal}`} aria-hidden="true" />
      </div>

      <p className="mt-5 min-h-12 text-center text-sm text-night-muted sm:text-base" aria-live="polite">
        {message}
      </p>

      <div className="mt-4 flex flex-col gap-5 border-t border-night-rule pt-5">
        <fieldset className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <legend className="sr-only">Night of Hanukkah</legend>
          <span className="text-sm text-night-muted sm:w-16" aria-hidden="true">
            Night
          </span>
          <div className="flex flex-wrap gap-1.5">
            {NIGHTS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => chooseNight(n)}
                aria-pressed={n === night}
                className={`relative h-9 w-9 rounded-full text-sm font-semibold tabular-nums transition-colors duration-150 ease-out ${focusRing} ${
                  n === night
                    ? "bg-brass text-night"
                    : "text-night-ink ring-1 ring-inset ring-night-rule hover:bg-night-2"
                }`}
              >
                {n}
                {n === tonight && (
                  <>
                    <span
                      className="absolute -top-0.5 right-0 h-2.5 w-2.5 rounded-full bg-flame ring-2 ring-night"
                      aria-hidden="true"
                    />
                    <span className="sr-only"> (tonight)</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">Candle colours</legend>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <span className="text-sm text-night-muted sm:w-16" aria-hidden="true">
                  Colour
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {CANDLE_COLOURS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => chooseEveryNightColour(c.id)}
                      aria-pressed={everyNightColour === c.id}
                      aria-label={`${c.label} on every night`}
                      title={`${c.label} on every night`}
                      className={`h-7 w-7 rounded-full ${c.className} ${focusRing} ${
                        everyNightColour === c.id ? "ring-2 ring-brass ring-offset-2 ring-offset-night" : ""
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickingColours((open) => !open)}
                  aria-expanded={pickingColours}
                  aria-controls="night-colours"
                  className={`rounded-full px-3 py-1 text-sm text-night-ink ring-1 ring-inset ring-night-rule transition-colors duration-150 ease-out hover:bg-night-2 ${focusRing}`}
                >
                  {pickingColours ? "Done" : "Colour each night"}
                </button>
                {pickingColours && (
                  <button
                    type="button"
                    onClick={() => setNightColours(DEFAULT_NIGHT_COLOURS)}
                    className={`rounded-full px-2 py-1 text-sm text-night-muted transition-colors duration-150 ease-out hover:text-night-ink ${focusRing}`}
                  >
                    Default pattern
                  </button>
                )}
              </div>
            </div>

            {pickingColours && (
              <div id="night-colours" className="flex flex-col gap-2 sm:pl-20">
                {NIGHTS.map((n) => (
                  <div key={n} role="group" aria-label={`Night ${n}`} className="flex items-center gap-2">
                    <span className="w-3 text-xs tabular-nums text-night-muted" aria-hidden="true">
                      {n}
                    </span>
                    {CANDLE_COLOURS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => chooseNightColour(n, c.id)}
                        aria-pressed={nightColours[n - 1] === c.id}
                        aria-label={c.label}
                        title={c.label}
                        className={`h-6 w-6 rounded-full ${c.className} ${focusRing} ${
                          nightColours[n - 1] === c.id ? "ring-2 ring-brass ring-offset-2 ring-offset-night" : ""
                        }`}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )}
          </fieldset>

          <button
            type="button"
            onClick={resetCandles}
            className={`self-start whitespace-nowrap rounded-full px-4 py-1.5 text-sm text-night-ink ring-1 ring-inset ring-night-rule transition-colors duration-150 ease-out hover:bg-night-2 sm:self-end ${focusRing}`}
          >
            Blow out the candles
          </button>
        </div>
      </div>
    </section>
  );
}
