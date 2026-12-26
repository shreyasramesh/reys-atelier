"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  CloudRain,
  Compass,
  Luggage,
  Search,
  Shuffle,
  SlidersHorizontal,
} from "lucide-react";
import { SudokuCapsule, TripForecast, WardrobeItem } from "@/lib/types";
import {
  GeoLocationOption,
  fetchTripForecast,
  searchCities,
} from "@/lib/weather";
import {
  SUDOKU_LINES,
  SudokuCell,
  SudokuLineKey,
  SudokuPalettePreset,
  buildSudokuGrid,
  extractLineCombo,
  generateSudokuCapsule,
  getSudokuSwapCandidates,
  sudokuComboToOutfit,
} from "@/lib/sudoku";
import { FlatLayStage } from "./FlatLayStage";
import { SwapDrawer } from "./SwapDrawer";

const QUICK_DESTINATIONS: GeoLocationOption[] = [
  { name: "New York", country: "USA", latitude: 40.7128, longitude: -74.006 },
  { name: "Tokyo", country: "Japan", latitude: 35.6762, longitude: 139.6503 },
  { name: "London", country: "UK", latitude: 51.5074, longitude: -0.1278 },
  { name: "Miami", country: "USA", latitude: 25.7617, longitude: -80.1918 },
  { name: "San Francisco", country: "USA", latitude: 37.7749, longitude: -122.4194 },
];

const FALLBACK_TRIP: TripForecast = {
  city: "Tokyo",
  country: "Japan",
  latitude: 35.6762,
  longitude: 139.6503,
  days: 5,
  avgHighC: 13,
  avgLowC: 6,
  avgFeelsHighC: 12,
  avgFeelsLowC: 4,
  minFeelsLikeC: 3,
  maxFeelsLikeC: 14,
  rainDays: 1,
  maxWindMph: 14,
  climateTag: "mild_layered",
};

const PALETTES: { id: SudokuPalettePreset; label: string }[] = [
  { id: "ds_earth", label: "DS Earth" },
  { id: "navy_cream", label: "Navy & Ivory" },
  { id: "urban_monochrome", label: "Monochrome" },
];

const PACK_STORAGE_KEY = "atelier_shrey_sudoku_packed_v1";

export function TravelSudokuView() {
  const [selectedCity, setSelectedCity] = useState<GeoLocationOption>(QUICK_DESTINATIONS[1]); // Tokyo default
  const [tripDays, setTripDays] = useState(5);
  const [forecast, setForecast] = useState<TripForecast>(FALLBACK_TRIP);
  const [loadingTrip, setLoadingTrip] = useState(false);

  const [query, setQuery] = useState("");
  const [cityResults, setCityResults] = useState<GeoLocationOption[]>([]);
  const [preset, setPreset] = useState<SudokuPalettePreset>("ds_earth");

  // User-customizable Sudoku capsule state
  const [capsule, setCapsule] = useState<SudokuCapsule>(() =>
    generateSudokuCapsule(FALLBACK_TRIP, "ds_earth")
  );

  // Active outfit combo (0..2 for each axis => 27 combinations!)
  const [topIdx, setTopIdx] = useState<0 | 1 | 2>(0);
  const [bottomIdx, setBottomIdx] = useState<0 | 1 | 2>(0);
  const [layerIdx, setLayerIdx] = useState<0 | 1 | 2>(0);
  const [shoeIdx, setShoeIdx] = useState<0 | 1>(0);
  const [activeLine, setActiveLine] = useState<SudokuLineKey | null>("row-0");
  const [peelLayer, setPeelLayer] = useState(false);

  // Pack mode checklist persisted to localStorage
  const [packMode, setPackMode] = useState(false);
  const [packedIds, setPackedIds] = useState<string[]>([]);

  // Swapping a cell in the 3x3 Sudoku grid
  const [swapTarget, setSwapTarget] = useState<{
    kind: "top" | "bottom" | "layer";
    slotIndex: 0 | 1 | 2;
  } | null>(null);

  // Hydrate packed checklist
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PACK_STORAGE_KEY);
      if (saved) setPackedIds(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  const togglePacked = (id: string) => {
    setPackedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(PACK_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Live Open-Meteo trip forecast
  useEffect(() => {
    let cancelled = false;
    setLoadingTrip(true);
    fetchTripForecast(selectedCity, tripDays)
      .then((f) => {
        if (!cancelled) {
          setForecast(f);
          setCapsule(generateSudokuCapsule(f, preset));
          setActiveLine("row-0");
          setTopIdx(0);
          setBottomIdx(0);
          setLayerIdx(0);
        }
      })
      .catch(() => {
        // keep current forecast
      })
      .finally(() => {
        if (!cancelled) setLoadingTrip(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCity, tripDays, preset]);

  // Debounced city search
  useEffect(() => {
    if (query.trim().length < 2) {
      setCityResults([]);
      return;
    }
    const timer = setTimeout(() => {
      searchCities(query).then(setCityResults).catch(() => setCityResults([]));
    }, 260);
    return () => clearTimeout(timer);
  }, [query]);

  const grid = useMemo(() => buildSudokuGrid(capsule), [capsule]);

  const activeOutfit = useMemo(
    () => sudokuComboToOutfit(capsule, topIdx, bottomIdx, layerIdx, shoeIdx, !peelLayer),
    [capsule, topIdx, bottomIdx, layerIdx, shoeIdx, peelLayer]
  );

  // Combo number 1..27
  const comboNumber = topIdx * 9 + bottomIdx * 3 + layerIdx + 1;

  const isCellActive = (cell: SudokuCell) => {
    if (cell.kind === "top") return cell.slotIndex === topIdx;
    if (cell.kind === "bottom") return cell.slotIndex === bottomIdx;
    return cell.slotIndex === layerIdx;
  };

  const handleSelectLine = (line: SudokuLineKey) => {
    setActiveLine(line);
    const combo = extractLineCombo(capsule, line);
    setTopIdx(combo.topIdx);
    setBottomIdx(combo.bottomIdx);
    setLayerIdx(combo.layerIdx);
    setPeelLayer(false);
  };

  const handleTapCell = (cell: SudokuCell) => {
    if (packMode) {
      togglePacked(cell.item.id);
      return;
    }
    setActiveLine(null);
    if (cell.kind === "top") setTopIdx(cell.slotIndex);
    if (cell.kind === "bottom") setBottomIdx(cell.slotIndex);
    if (cell.kind === "layer") {
      setLayerIdx(cell.slotIndex);
      setPeelLayer(false);
    }
  };

  const handleShuffleCombo = () => {
    setActiveLine(null);
    setTopIdx(((topIdx + 1) % 3) as 0 | 1 | 2);
    setBottomIdx(((bottomIdx + 2) % 3) as 0 | 1 | 2);
    setLayerIdx(((layerIdx + 1) % 3) as 0 | 1 | 2);
  };

  const swapCandidates = useMemo(() => {
    if (!swapTarget) return [];
    return getSudokuSwapCandidates(capsule, swapTarget.kind, swapTarget.slotIndex);
  }, [capsule, swapTarget]);

  const handleApplySwap = (item: WardrobeItem | null) => {
    if (!swapTarget || !item) return;
    setCapsule((prev) => {
      const next = { ...prev };
      if (swapTarget.kind === "top") {
        const arr = [...prev.tops] as [WardrobeItem, WardrobeItem, WardrobeItem];
        arr[swapTarget.slotIndex] = item;
        next.tops = arr;
      } else if (swapTarget.kind === "bottom") {
        const arr = [...prev.bottoms] as [WardrobeItem, WardrobeItem, WardrobeItem];
        arr[swapTarget.slotIndex] = item;
        next.bottoms = arr;
      } else {
        const arr = [...prev.layers] as [WardrobeItem, WardrobeItem, WardrobeItem];
        arr[swapTarget.slotIndex] = item;
        next.layers = arr;
      }
      return next;
    });
  };

  const allPackItems = useMemo(() => {
    const core = [...capsule.tops, ...capsule.bottoms, ...capsule.layers];
    const extras: WardrobeItem[] = [capsule.shoes[0], capsule.shoes[1], capsule.belt];
    if (capsule.headwear) extras.push(capsule.headwear);
    if (capsule.scarf) extras.push(capsule.scarf);
    return [...core, ...extras];
  }, [capsule]);

  const packedCount = allPackItems.filter((i) => packedIds.includes(i.id)).length;

  return (
    <div className="mx-auto max-w-5xl px-3.5 sm:px-6 pb-24 sm:pb-12">
      {/* 1. DESTINATION & FORECAST BAR */}
      <section className="rounded-2xl bg-white/85 backdrop-blur-md border border-black/[0.06] p-3.5 shadow-[0_4px_18px_rgba(26,24,22,0.04)] mb-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
          {/* City Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-[#9E968B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Destination (${forecast.city})...`}
              className="w-full rounded-full bg-[#FAF8F4] border border-black/[0.08] pl-8 pr-3 py-1.5 text-xs text-[#1A1816] placeholder:text-[#9E968B] focus:outline-none focus:border-[#3B2B22]"
            />
            {cityResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-50 rounded-2xl bg-white shadow-xl border border-black/10 overflow-hidden">
                {cityResults.map((c, idx) => (
                  <button
                    key={`${c.name}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedCity(c);
                      setQuery("");
                      setCityResults([]);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-[#F5F2EC] flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-medium text-[#1A1816]">{c.name}</span>
                    <span className="text-[11px] text-[#6B655D]">
                      {[c.admin, c.country].filter(Boolean).join(", ")}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Trip Days + Forecast Summary */}
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <div className="flex items-center gap-1 rounded-full bg-[#F3EFE8] p-0.5 text-[11px]">
              {[3, 5, 7, 10].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTripDays(d)}
                  className={`rounded-full px-2 py-0.5 font-medium cursor-pointer transition-all ${
                    tripDays === d
                      ? "bg-[#1A1816] text-[#F5F2EC]"
                      : "text-[#6B655D] hover:text-[#1A1816]"
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-[#1A1816] font-medium bg-[#FAF8F4] border border-black/[0.06] rounded-full px-2.5 py-1 whitespace-nowrap">
              <Compass className="w-3.5 h-3.5 text-[#8C6239]" />
              <span>
                Feels {forecast.avgFeelsLowC}°–{forecast.avgFeelsHighC}°C
              </span>
              {forecast.rainDays > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[11px] text-[#23468C]">
                  <CloudRain className="w-3 h-3" />
                  {forecast.rainDays}d
                </span>
              )}
              {loadingTrip && (
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#8C6239] animate-pulse" />
              )}
            </div>
          </div>
        </div>

        {/* Quick Cities + Palette Presets */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {QUICK_DESTINATIONS.map((c) => {
              const active = selectedCity.name === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCity(c)}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-all ${
                    active
                      ? "bg-[#3B2B22] text-white border-[#3B2B22]"
                      : "bg-[#FAF8F4] text-[#6B655D] border-black/[0.06] hover:text-[#1A1816]"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-all ${
                  preset === p.id
                    ? "bg-[#1A1816] text-[#F5F2EC] border-[#1A1816]"
                    : "bg-white text-[#6B655D] border-black/[0.08] hover:text-[#1A1816]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. SUDOKU GRID + LIVE MANNEQUIN TRY-ON */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Top: Live Flat-Lay Preview of Selected Sudoku Line or Trio */}
        <div className="lg:col-span-5 space-y-2.5">
          <FlatLayStage
            slots={activeOutfit}
            compact
            timeSlot={forecast.climateTag === "cold" ? "morning" : "midday"}
            formulaTag={
              activeLine
                ? `Sudoku ${SUDOKU_LINES[activeLine].label} · #${comboNumber}/27`
                : `Mix #${comboNumber} of 27`
            }
            microclimateHint={`${forecast.city} · ${capsule.paletteName}`}
            hideOuter={peelLayer}
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setPeelLayer((p) => !p)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border cursor-pointer transition-all ${
                peelLayer
                  ? "bg-[#3B2B22] text-white border-[#3B2B22]"
                  : "bg-white text-[#1A1816] border-black/10"
              }`}
            >
              {peelLayer ? "Add Layer" : "No Layer"}
            </button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={handleShuffleCombo}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1A1816] text-[#F5F2EC] px-4 py-1.5 text-xs font-semibold cursor-pointer hover:bg-[#3B2B22]"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Try Random (of 27)</span>
            </motion.button>
          </div>
        </div>

        {/* Right/Bottom: Interactive 3x3 Sudoku Packing Grid + Minimal Essentials */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-2xl bg-white/90 border border-black/[0.06] p-4 shadow-[0_4px_16px_rgba(26,24,22,0.04)]">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="font-serif text-2xl text-[#1A1816] leading-tight">
                  9-Piece Sudoku Grid
                </h2>
                <p className="text-xs text-[#6B655D] mt-0.5">
                  3 Tops · 3 Bottoms · 3 Layers = <strong>27 outfits</strong>. Tap any line or
                  cell to try it on.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPackMode((m) => !m)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border cursor-pointer transition-all ${
                  packMode
                    ? "bg-[#566047] text-white border-[#566047]"
                    : "bg-[#FAF8F4] text-[#1A1816] border-black/10 hover:bg-[#F3EFE8]"
                }`}
              >
                <Luggage className="w-3.5 h-3.5" />
                <span>
                  {packMode ? `Packing (${packedCount}/${allPackItems.length})` : "Pack Mode"}
                </span>
              </button>
            </div>

            {/* @ajmaldanial Line Selectors: 3 Rows, 3 Cols, 1 Diagonal */}
            {!packMode && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5 mb-1">
                {(Object.keys(SUDOKU_LINES) as SudokuLineKey[]).map((key) => {
                  const selected = activeLine === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectLine(key)}
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-all ${
                        selected
                          ? "bg-[#3B2B22] text-white border-[#3B2B22] shadow-xs"
                          : "bg-[#FAF8F4] text-[#6B655D] border-black/[0.06] hover:text-[#1A1816]"
                      }`}
                    >
                      {SUDOKU_LINES[key].label}
                      {key === "diag" ? " ↗" : ""}
                    </button>
                  );
                })}
              </div>
            )}

            {/* EXACT 3x3 LATIN-SQUARE SUDOKU GRID with clean @ajmaldanial connector line behind cells */}
            <div className="relative">
              {!packMode && activeLine && (
                <svg
                  viewBox="0 0 300 300"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full z-0"
                  aria-hidden="true"
                >
                  {(() => {
                    const coords = SUDOKU_LINES[activeLine].coords;
                    const start = coords[0];
                    const end = coords[coords.length - 1];
                    const x1 = start[1] * 100 + 50;
                    const y1 = start[0] * 100 + 50;
                    const x2 = end[1] * 100 + 50;
                    const y2 = end[0] * 100 + 50;
                    return (
                      <motion.line
                        key={activeLine}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="#8C6239"
                        strokeWidth="6"
                        strokeLinecap="round"
                        initial={{ pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.45 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                      />
                    );
                  })()}
                </svg>
              )}
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 relative z-10">
              {grid.flat().map((cell) => {
                const active = !packMode && isCellActive(cell);
                const packed = packedIds.includes(cell.item.id);
                const kindBadge =
                  cell.kind === "top"
                    ? "bg-[#EFECE5] text-[#3B2B22]"
                    : cell.kind === "layer"
                      ? "bg-[#E6ECE1] text-[#39452D]"
                      : "bg-[#E6E9EF] text-[#23334F]";
                return (
                  <motion.div
                    key={`${cell.row}-${cell.col}-${cell.item.id}`}
                    layout
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleTapCell(cell)}
                    className={`relative rounded-2xl p-2 sm:p-2.5 border transition-all cursor-pointer select-none ${
                      packMode
                        ? packed
                          ? "bg-[#F1F5EE] border-[#566047] ring-1 ring-[#566047]/30"
                          : "bg-[#FAF8F4] border-black/[0.07]"
                        : active
                          ? "bg-white border-[#3B2B22] ring-2 ring-[#3B2B22]/25 shadow-md"
                          : "bg-[#FAF8F4] border-black/[0.06] opacity-75 hover:opacity-100"
                    }`}
                  >
                    {/* Top row: Role badge + Swap or Pack checkmark */}
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${kindBadge}`}
                      >
                        {cell.kind}
                      </span>

                      {packMode ? (
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full ${
                            packed
                              ? "bg-[#566047] text-white"
                              : "border border-black/20 text-transparent"
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSwapTarget({
                              kind: cell.kind,
                              slotIndex: cell.slotIndex,
                            });
                          }}
                          aria-label={`Swap ${cell.item.name}`}
                          className="rounded-full p-1 text-[#9E968B] hover:text-[#1A1816] hover:bg-black/5 cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Transparent Garment Cutout */}
                    <div className="h-20 sm:h-24 w-full flex items-center justify-center my-1 rounded-xl bg-[#EFECE5]/70 p-1">
                      <img
                        src={cell.item.image}
                        alt={cell.item.name}
                        className={`max-h-full max-w-full object-contain drop-shadow-[0_4px_7px_rgba(26,24,22,0.16)] transition-transform ${
                          active ? "scale-105" : ""
                        }`}
                      />
                    </div>

                    <p className="text-[10px] sm:text-[11px] font-medium text-[#1A1816] truncate text-center leading-tight">
                      {cell.item.name.replace(/^(Banana Republic|Abercrombie|Taylor Stitch|Oak \+ Fort)\s+/i, "")}
                    </p>
                  </motion.div>
                );
              })}
              </div>
            </div>
          </div>

          {/* Minimal Essentials Row (Just like @ajmaldanial below Row 3: 2 Shoes + Belt + Cap/Scarf) */}
          <div className="rounded-2xl bg-white/85 border border-black/[0.06] p-3.5 shadow-[0_4px_16px_rgba(26,24,22,0.03)]">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9E968B]">
                Carry-On Essentials · 2 Shoes + Belt
              </p>
              <span className="text-[11px] text-[#6B655D]">
                {allPackItems.length} total items
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {capsule.shoes.map((shoe, idx) => {
                const isSelectedShoe = !packMode && shoeIdx === idx;
                const packed = packedIds.includes(shoe.id);
                return (
                  <button
                    key={shoe.id}
                    type="button"
                    onClick={() => {
                      if (packMode) togglePacked(shoe.id);
                      else setShoeIdx(idx as 0 | 1);
                    }}
                    className={`relative flex flex-col items-center rounded-xl p-2 border transition-all cursor-pointer ${
                      packMode
                        ? packed
                          ? "bg-[#F1F5EE] border-[#566047]"
                          : "bg-[#FAF8F4] border-black/[0.06]"
                        : isSelectedShoe
                          ? "bg-white border-[#3B2B22] ring-1 ring-[#3B2B22]"
                          : "bg-[#FAF8F4] border-black/[0.06] opacity-75 hover:opacity-100"
                    }`}
                  >
                    {packMode && packed && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#566047] absolute top-1.5 right-1.5" />
                    )}
                    <span className="text-[9px] font-semibold uppercase text-[#6B655D] whitespace-nowrap">
                      {idx === 0 ? "Sneaker" : "Smart"}
                    </span>
                    <div className="h-12 w-full flex items-center justify-center my-1">
                      <img
                        src={shoe.image}
                        alt={shoe.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <span className="text-[10px] font-medium text-[#1A1816] truncate w-full text-center">
                      {shoe.brand ?? shoe.name.split(" ")[0]}
                    </span>
                  </button>
                );
              })}

              {/* Belt */}
              <button
                type="button"
                onClick={() => packMode && togglePacked(capsule.belt.id)}
                className={`relative flex flex-col items-center rounded-xl p-2 border transition-all ${
                  packMode ? "cursor-pointer" : "cursor-default"
                } ${
                  packMode && packedIds.includes(capsule.belt.id)
                    ? "bg-[#F1F5EE] border-[#566047]"
                    : "bg-[#FAF8F4] border-black/[0.06]"
                }`}
              >
                {packMode && packedIds.includes(capsule.belt.id) && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#566047] absolute top-1.5 right-1.5" />
                )}
                <span className="text-[9px] font-semibold uppercase text-[#6B655D]">Belt</span>
                <div className="h-12 w-full flex items-center justify-center my-1">
                  <img
                    src={capsule.belt.image}
                    alt={capsule.belt.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <span className="text-[10px] font-medium text-[#1A1816] truncate w-full text-center">
                  {capsule.belt.brand ?? "Leather"}
                </span>
              </button>

              {/* Optional Cap or Scarf */}
              {(capsule.scarf ?? capsule.headwear) && (
                <button
                  type="button"
                  onClick={() => {
                    const acc = capsule.scarf ?? capsule.headwear;
                    if (packMode && acc) togglePacked(acc.id);
                  }}
                  className={`relative flex flex-col items-center rounded-xl p-2 border transition-all ${
                    packMode ? "cursor-pointer" : "cursor-default"
                  } ${
                    packMode && packedIds.includes((capsule.scarf ?? capsule.headwear)!.id)
                      ? "bg-[#F1F5EE] border-[#566047]"
                      : "bg-[#FAF8F4] border-black/[0.06]"
                  }`}
                >
                  {packMode && packedIds.includes((capsule.scarf ?? capsule.headwear)!.id) && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#566047] absolute top-1.5 right-1.5" />
                  )}
                  <span className="text-[9px] font-semibold uppercase text-[#6B655D]">
                    {capsule.scarf ? "Scarf" : "Cap"}
                  </span>
                  <div className="h-12 w-full flex items-center justify-center my-1">
                    <img
                      src={(capsule.scarf ?? capsule.headwear)!.image}
                      alt={(capsule.scarf ?? capsule.headwear)!.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <span className="text-[10px] font-medium text-[#1A1816] truncate w-full text-center">
                    {(capsule.scarf ?? capsule.headwear)!.brand ?? "Accent"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sudoku Cell Swapper (Palette-Harmonized!) */}
      <SwapDrawer
        open={swapTarget !== null}
        title={
          swapTarget
            ? `Swap Sudoku ${
                swapTarget.kind === "top"
                  ? "Top"
                  : swapTarget.kind === "bottom"
                    ? "Bottom"
                    : "Layer"
              }`
            : ""
        }
        subtitle="Ranked for 100% Sudoku color compatibility across all 27 combinations"
        items={swapCandidates}
        selectedId={
          swapTarget
            ? swapTarget.kind === "top"
              ? capsule.tops[swapTarget.slotIndex].id
              : swapTarget.kind === "bottom"
                ? capsule.bottoms[swapTarget.slotIndex].id
                : capsule.layers[swapTarget.slotIndex].id
            : null
        }
        onSelect={handleApplySwap}
        onClose={() => setSwapTarget(null)}
      />
    </div>
  );
}
