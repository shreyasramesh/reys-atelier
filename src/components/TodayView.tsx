"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  CloudFog,
  CloudRain,
  CloudSun,
  MapPin,
  RefreshCw,
  Shirt,
  Sparkles,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import {
  ComfortBias,
  DayWeather,
  OutfitSlots,
  PantFoundation,
  StyledLook,
  TimeSlot,
  Vibe,
  WardrobeItem,
} from "@/lib/types";
import {
  FALLBACK_SF_WEATHER,
  SF_MICROCLIMATES,
  fetchDayWeather,
  getDefaultTimeSlot,
} from "@/lib/weather";
import {
  adaptLookForTimeSlot,
  generateDailyLooks,
  getSwapCandidates,
} from "@/lib/stylist";
import { FlatLayStage } from "./FlatLayStage";
import { SwapDrawer } from "./SwapDrawer";

const VIBES: { id: Vibe; label: string }[] = [
  { id: "sf_casual", label: "SF Casual" },
  { id: "smart_work", label: "Smart Work" },
  { id: "elevated_evening", label: "Evening" },
  { id: "cozy_layered", label: "Cozy" },
];

const PANT_FOUNDATIONS: { id: PantFoundation | "all"; label: string }[] = [
  { id: "all", label: "All Pants" },
  { id: "pleated", label: "Pleated" },
  { id: "chino", label: "Chino" },
  { id: "jeans", label: "Jeans" },
  { id: "textured", label: "Textured" },
];

const SLOT_LABELS: { key: keyof OutfitSlots; label: string; optional: boolean }[] = [
  { key: "bottom", label: "Bottom", optional: false },
  { key: "base", label: "Base", optional: true },
  { key: "mid", label: "Mid", optional: true },
  { key: "outer", label: "Outer", optional: true },
  { key: "shoe", label: "Shoes", optional: false },
  { key: "belt", label: "Belt", optional: true },
  { key: "headwear", label: "Cap", optional: true },
  { key: "scarf", label: "Scarf", optional: true },
];

function WeatherIcon({ code, className = "w-4 h-4" }: { code: number; className?: string }) {
  if (code === 0) return <Sun className={className} />;
  if (code === 45 || code === 48) return <CloudFog className={className} />;
  if (code >= 51 && code <= 82) return <CloudRain className={className} />;
  return <CloudSun className={className} />;
}

export function TodayView() {
  const [microIdx, setMicroIdx] = useState(0);
  const [weather, setWeather] = useState<DayWeather>(FALLBACK_SF_WEATHER);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [timeSlot, setTimeSlot] = useState<TimeSlot>("midday");
  const [comfortBias, setComfortBias] = useState<ComfortBias>(0);
  const [vibe, setVibe] = useState<Vibe>("sf_casual");
  const [pantFoundation, setPantFoundation] = useState<PantFoundation | "all">("all");

  const [lookIndex, setLookIndex] = useState(0);
  const [overrides, setOverrides] = useState<Partial<OutfitSlots>>({});
  const [peelOuterManual, setPeelOuterManual] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [swapSlot, setSwapSlot] = useState<keyof OutfitSlots | null>(null);

  // Set default local SF time slot on client mount
  useEffect(() => {
    setTimeSlot(getDefaultTimeSlot());
  }, []);

  // Fetch live Open-Meteo SF microclimate weather
  useEffect(() => {
    let cancelled = false;
    const loc = SF_MICROCLIMATES[microIdx];
    setLoadingWeather(true);
    fetchDayWeather(loc.latitude, loc.longitude, loc.name)
      .then((data) => {
        if (!cancelled) setWeather(data);
      })
      .catch(() => {
        // Keep graceful SF fallback
      })
      .finally(() => {
        if (!cancelled) setLoadingWeather(false);
      });
    return () => {
      cancelled = true;
    };
  }, [microIdx]);

  // Base generation anchored on coolest Feels-Like part of day (morning/evening) so your full SF layer stack is ready,
  // then Morning / Midday / Evening smoothly peels & restores layers!
  const anchorWeather = useMemo(() => {
    const m = weather.slots.morning;
    const e = weather.slots.evening;
    return m.feelsLikeC <= e.feelsLikeC ? m : e;
  }, [weather]);

  const rankedLooks: StyledLook[] = useMemo(() => {
    return generateDailyLooks({
      weather: anchorWeather,
      vibe,
      comfortBias,
      pantFoundation,
    });
  }, [anchorWeather, vibe, comfortBias, pantFoundation]);

  // Reset manual overrides whenever high-level filters change
  useEffect(() => {
    setLookIndex(0);
    setOverrides({});
    setPeelOuterManual(false);
  }, [vibe, pantFoundation, comfortBias, microIdx]);

  const activeLook = rankedLooks[lookIndex % Math.max(1, rankedLooks.length)] ?? rankedLooks[0];
  const currentSlotWeather = weather.slots[timeSlot];

  // Combine generated look -> user swaps -> Morning/Midday/Evening WeatherFit layer adaptation
  const mergedLook: StyledLook | null = useMemo(() => {
    if (!activeLook) return null;
    return {
      ...activeLook,
      slots: { ...activeLook.slots, ...overrides } as OutfitSlots,
    };
  }, [activeLook, overrides]);

  const adapted = useMemo(() => {
    if (!mergedLook) return null;
    return adaptLookForTimeSlot(mergedLook, timeSlot, currentSlotWeather, comfortBias);
  }, [mergedLook, timeSlot, currentSlotWeather, comfortBias]);

  const displaySlots = adapted?.slots ?? mergedLook?.slots;
  const effectiveTucked = mergedLook?.tucked ?? false;

  // Live layering steps synchronized with currently active/peeled layers!
  const liveLayeringSteps = useMemo(() => {
    if (!displaySlots) return [];
    const steps: string[] = [];
    const pLabel = displaySlots.bottom.pantFoundation
      ? {
          jeans: "Denim foundation",
          chino: "Chino foundation",
          pleated: "Pleated trouser foundation",
          textured: "Textured pant foundation",
        }[displaySlots.bottom.pantFoundation]
      : "Bottom-up foundation";
    steps.push(`1. Start bottom-up: ${displaySlots.bottom.name} (${pLabel}).`);
    if (displaySlots.base && displaySlots.mid) {
      steps.push(
        `2. Layer ${displaySlots.base.name} underneath so the crisp collar peeks out beneath ${displaySlots.mid.name}.`
      );
    } else if (displaySlots.mid) {
      steps.push(
        `2. Pair with ${displaySlots.mid.name}${effectiveTucked ? " cleanly tucked for 1/3–2/3 leg elongation" : ""}.`
      );
    } else if (displaySlots.base) {
      steps.push(
        `2. Keep the base crisp with ${displaySlots.base.name}${effectiveTucked ? " (tucked for 1/3–2/3 ratio)" : ""}.`
      );
    }
    const activeOuter = peelOuterManual ? null : displaySlots.outer;
    const activeScarf = peelOuterManual ? null : displaySlots.scarf;
    if (activeOuter) {
      const propNote =
        activeOuter.proportion === "cropped"
          ? " — cropped hit keeps 1/3–2/3 balance for 5'8\""
          : activeOuter.proportion === "long"
            ? " — long vertical column elongates your frame"
            : "";
      steps.push(`3. Frame with ${activeOuter.name}${propNote}.`);
    }
    const accParts = [displaySlots.shoe.name];
    if (displaySlots.belt) accParts.push(displaySlots.belt.name);
    if (activeScarf) accParts.push(activeScarf.name);
    if (displaySlots.headwear) accParts.push(displaySlots.headwear.name);
    steps.push(`${activeOuter ? "4" : "3"}. Ground with ${accParts.join(" + ")}.`);
    return steps;
  }, [displaySlots, effectiveTucked, peelOuterManual]);

  const swapCandidates = useMemo(() => {
    if (!swapSlot || !displaySlots) return [];
    return getSwapCandidates(swapSlot, displaySlots);
  }, [swapSlot, displaySlots]);

  const handleNextLook = () => {
    setLookIndex((prev) => (prev + 1) % Math.max(1, rankedLooks.length));
    setOverrides({});
    setPeelOuterManual(false);
  };

  const handleSelectSwap = (item: WardrobeItem | null) => {
    if (!swapSlot) return;
    setOverrides((prev) => ({ ...prev, [swapSlot]: item }));
    if (swapSlot === "outer" && item) {
      setPeelOuterManual(false);
    }
  };

  if (!mergedLook || !displaySlots) return null;

  return (
    <div className="mx-auto max-w-5xl px-3.5 sm:px-6 pb-24 sm:pb-12">
      {/* 1. COMPACT WEATHERFIT STRIP */}
      <section className="rounded-2xl bg-white/85 backdrop-blur-md border border-black/[0.06] px-3.5 py-3 shadow-[0_4px_18px_rgba(26,24,22,0.04)] mb-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* SF Microclimate Switcher */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMicroIdx((i) => (i + 1) % SF_MICROCLIMATES.length)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EFE8] px-2.5 py-1 text-xs font-medium text-[#1A1816] hover:bg-[#EAE4D9] transition-colors cursor-pointer"
              title="Tap to switch SF microclimate"
            >
              <MapPin className="w-3.5 h-3.5 text-[#8C6239]" />
              <span>{SF_MICROCLIMATES[microIdx].name}</span>
              <span className="text-[10px] text-[#6B655D] hidden sm:inline">
                · {SF_MICROCLIMATES[microIdx].admin}
              </span>
            </button>
            <div className="flex items-center gap-1.5 text-xs text-[#6B655D]">
              <WeatherIcon code={currentSlotWeather.weatherCode} className="w-4 h-4 text-[#3B2B22]" />
              <span className="font-semibold text-[#1A1816]">
                Feels {currentSlotWeather.feelsLikeC}°C
              </span>
              <span className="text-[11px]">
                ({currentSlotWeather.tempC}°C)
              </span>
              <span className="inline-flex items-center gap-0.5 text-[11px]">
                <Wind className="w-3 h-3" />
                {currentSlotWeather.windMph}mph
              </span>
              {currentSlotWeather.precipProb >= 20 && (
                <span className="text-[11px] text-[#23468C] font-medium">
                  · {currentSlotWeather.precipProb}% rain
                </span>
              )}
              {loadingWeather && (
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#8C6239] animate-pulse" />
              )}
            </div>
          </div>

          {/* Comfort Feel Calibration (WeatherFit signature) */}
          <div className="flex items-center gap-1 rounded-full bg-[#F3EFE8] p-0.5 text-[11px]">
            <Thermometer className="w-3 h-3 text-[#6B655D] ml-1.5 mr-0.5" />
            {(
              [
                { val: -1 as ComfortBias, label: "Run Cold" },
                { val: 0 as ComfortBias, label: "Neutral" },
                { val: 1 as ComfortBias, label: "Run Warm" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.val}
                type="button"
                onClick={() => setComfortBias(opt.val)}
                className={`rounded-full px-2 py-0.5 font-medium transition-all cursor-pointer ${
                  comfortBias === opt.val
                    ? "bg-[#1A1816] text-[#F5F2EC] shadow-xs"
                    : "text-[#6B655D] hover:text-[#1A1816]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Morning / Midday / Evening Microclimate Scrubber */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {(["morning", "midday", "evening"] as TimeSlot[]).map((slot) => {
            const s = weather.slots[slot];
            const active = timeSlot === slot;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setTimeSlot(slot);
                  setPeelOuterManual(false);
                }}
                className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-left transition-all cursor-pointer border ${
                  active
                    ? "bg-[#1A1816] text-[#F5F2EC] border-[#1A1816] shadow-xs"
                    : "bg-[#FAF8F4] text-[#1A1816] border-black/[0.05] hover:bg-[#F3EFE8]"
                }`}
              >
                <div>
                  <div className="text-[11px] font-semibold leading-none">{s.label}</div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      active ? "text-white/70" : "text-[#6B655D]"
                    }`}
                  >
                    {s.hourLabel}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-semibold leading-none">
                    {s.feelsLikeC}°C
                  </div>
                  <div
                    className={`text-[10px] mt-0.5 ${
                      active ? "text-white/70" : "text-[#6B655D]"
                    }`}
                  >
                    Feels · {s.windMph}mph
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. MAIN WORKSPACE: ANIMATED MANNEQUIN + BOTTOM-UP CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Top Column: Animated Editorial Flat-Lay Stage */}
        <div className="lg:col-span-6 space-y-2.5">
          <FlatLayStage
            slots={displaySlots}
            weather={currentSlotWeather}
            timeSlot={timeSlot}
            hideOuter={peelOuterManual}
            showBreakdown={showBreakdown}
            layeringSteps={liveLayeringSteps}
            formulaTag={mergedLook.formulaTag}
            microclimateHint={
              peelOuterManual && displaySlots.outer
                ? `Outer peeled off — tap any piece to swap`
                : adapted?.microclimateHint
            }
            onToggleBreakdown={() => setShowBreakdown((b) => !b)}
            onTapSlot={(k) => setSwapSlot(k)}
          />

          {/* Tactile Flat-Lay Action Row — clean single line on 390px phone */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {displaySlots.outer ? (
                <button
                  type="button"
                  onClick={() => setPeelOuterManual((p) => !p)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                    peelOuterManual
                      ? "bg-[#3B2B22] text-white border-[#3B2B22]"
                      : "bg-white text-[#1A1816] border-black/10 hover:bg-[#FAF8F4]"
                  }`}
                >
                  <Shirt className="w-3.5 h-3.5 shrink-0" />
                  <span>{peelOuterManual ? "Put Outer Back" : "Peel Outer"}</span>
                </button>
              ) : (
                <span className="text-[11px] text-[#6B655D] pl-1">
                  Tap any piece to swap
                </span>
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={handleNextLook}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1816] text-[#F5F2EC] px-4 py-1.5 text-xs font-semibold shadow-sm hover:bg-[#3B2B22] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>
                Next Look ({(lookIndex % Math.max(1, rankedLooks.length)) + 1}/
                {rankedLooks.length})
              </span>
            </motion.button>
          </div>
        </div>

        {/* Right/Bottom Column: Vibe, Bottom-Up Pant Foundation, Active Pieces Tray */}
        <div className="lg:col-span-6 space-y-3">
          {/* Look Headline + DS Note */}
          <div className="rounded-2xl bg-white/85 border border-black/[0.06] p-4 shadow-[0_4px_16px_rgba(26,24,22,0.03)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl text-[#1A1816] leading-tight">
                  {mergedLook.title}
                </h2>
                <p className="mt-1 text-xs text-[#6B655D] leading-relaxed">
                  {mergedLook.stylistNote}
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#F3EFE8] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#3B2B22]">
                <Sparkles className="w-3 h-3 text-[#8C6239]" />
                DS × SF
              </span>
            </div>

            {/* Vibe Pills */}
            <div className="mt-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9E968B] mb-1.5">
                Occasion
              </p>
              <div className="flex flex-wrap gap-1.5">
                {VIBES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVibe(v.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-all cursor-pointer border ${
                      vibe === v.id
                        ? "bg-[#1A1816] text-[#F5F2EC] border-[#1A1816]"
                        : "bg-[#FAF8F4] text-[#6B655D] border-black/[0.06] hover:text-[#1A1816]"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            {/* @maddygstyle Bottom-Up Pant Foundation Filter */}
            <div className="mt-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9E968B] mb-1.5">
                Build Bottom-Up · Pant Foundation
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PANT_FOUNDATIONS.map((pf) => (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={() => setPantFoundation(pf.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-all cursor-pointer border ${
                      pantFoundation === pf.id
                        ? "bg-[#3B2B22] text-[#F5F2EC] border-[#3B2B22]"
                        : "bg-[#FAF8F4] text-[#6B655D] border-black/[0.06] hover:text-[#1A1816]"
                    }`}
                  >
                    {pf.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Compact Piece Ledger — exact names + quick-add for empty slots (zero duplicate image bloat) */}
          <div className="rounded-2xl bg-white/85 border border-black/[0.06] p-4 shadow-[0_4px_16px_rgba(26,24,22,0.03)]">
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9E968B]">
                Pieces in This Flat-Lay
              </p>
              <span className="text-[11px] text-[#6B655D]">Tap to swap or add</span>
            </div>

            <div className="divide-y divide-black/[0.05]">
              {SLOT_LABELS.filter(({ key }) => Boolean(displaySlots[key])).map(({ key, label }) => {
                const item = displaySlots[key]!;
                const isPeeled = (key === "outer" || key === "scarf") && peelOuterManual;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSwapSlot(key)}
                    className={`w-full flex items-center justify-between gap-3 py-2 text-left hover:bg-[#FAF8F4] -mx-2 px-2 rounded-xl transition-colors cursor-pointer ${
                      isPeeled ? "opacity-45" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0 w-12 text-[10px] font-semibold uppercase tracking-wider text-[#9E968B]">
                        {label}
                      </span>
                      <span className="text-xs font-medium text-[#1A1816] truncate">
                        {item.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-[10px] font-medium text-[#8C6239]">
                      {isPeeled ? "Peeled" : "Swap"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quick-add pills ONLY for empty optional slots */}
            {SLOT_LABELS.some(({ key }) => !displaySlots[key]) && (
              <div className="mt-2.5 pt-2.5 border-t border-black/[0.05] flex flex-wrap gap-1.5">
                {SLOT_LABELS.filter(({ key }) => !displaySlots[key]).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSwapSlot(key)}
                    className="rounded-full border border-dashed border-black/15 px-2.5 py-1 text-[11px] font-medium text-[#6B655D] hover:border-[#3B2B22] hover:text-[#1A1816] transition-colors cursor-pointer"
                  >
                    + Add {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom-Sheet Garment Swapper */}
      <SwapDrawer
        open={swapSlot !== null}
        title={
          swapSlot
            ? `Swap ${SLOT_LABELS.find((s) => s.key === swapSlot)?.label ?? swapSlot}`
            : ""
        }
        subtitle="Sorted by color harmony with your current outfit & wheatish skin palette"
        items={swapCandidates}
        selectedId={swapSlot ? displaySlots[swapSlot]?.id ?? null : null}
        allowClear={
          swapSlot ? SLOT_LABELS.find((s) => s.key === swapSlot)?.optional ?? false : false
        }
        onSelect={handleSelectSwap}
        onClose={() => setSwapSlot(null)}
      />
    </div>
  );
}
