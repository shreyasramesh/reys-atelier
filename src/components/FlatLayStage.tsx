"use client";

import React, { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Layers, Sparkles } from "lucide-react";
import { OutfitSlots, TimeSlot, WardrobeItem, WeatherSlotData } from "@/lib/types";

interface FlatLayStageProps {
  slots: OutfitSlots;
  weather?: WeatherSlotData | null;
  timeSlot?: TimeSlot;
  hideOuter?: boolean;
  showBreakdown?: boolean;
  layeringSteps?: string[];
  formulaTag?: string;
  microclimateHint?: string;
  onToggleBreakdown?: () => void;
  onTapSlot?: (slotKey: keyof OutfitSlots) => void;
  compact?: boolean;
}

interface RightPiece {
  slotKey: keyof OutfitSlots;
  item: WardrobeItem;
  tag: string;
}

function getMatteAtmosphere(weather?: WeatherSlotData | null, timeSlot: TimeSlot = "midday") {
  // Subtle gallery studio tint inspired by WeatherFit while keeping garment colors 100% accurate
  const isRainy = weather?.isRainy ?? false;
  if (timeSlot === "evening") {
    return isRainy
      ? "linear-gradient(180deg, #E4E6EC 0%, #ECECEF 55%, #EFF0F2 100%)"
      : "linear-gradient(180deg, #E6E7EE 0%, #EFEFF2 60%, #F1F1F3 100%)";
  }
  if (timeSlot === "morning") {
    return "linear-gradient(180deg, #EAECEF 0%, #F0F0F1 55%, #F2F1EE 100%)";
  }
  return isRainy
    ? "linear-gradient(180deg, #E7EAEE 0%, #EFF0F2 100%)"
    : "linear-gradient(180deg, #F0EFEA 0%, #F1F1F2 50%, #EFEFF1 100%)";
}

const PIECE_SPRING = {
  type: "spring" as const,
  stiffness: 240,
  damping: 24,
  mass: 0.9,
};

export function FlatLayStage({
  slots,
  weather,
  timeSlot = "midday",
  hideOuter = false,
  showBreakdown = false,
  layeringSteps = [],
  formulaTag,
  microclimateHint,
  onToggleBreakdown,
  onTapSlot,
  compact = false,
}: FlatLayStageProps) {
  const matteBg = useMemo(() => getMatteAtmosphere(weather, timeSlot), [weather, timeSlot]);

  const activeOuter = hideOuter ? null : slots.outer;
  const activeScarf = hideOuter ? null : slots.scarf;

  // Top-Left Hero Piece: Outer -> else Mid -> else Base
  // When Outer peels off, Mid or Base smoothly glides via layoutId into the Top-Left Hero spot!
  const heroUpper: { slotKey: keyof OutfitSlots; item: WardrobeItem; tag: string } | null =
    activeOuter
      ? { slotKey: "outer", item: activeOuter, tag: "Outer" }
      : slots.mid
        ? { slotKey: "mid", item: slots.mid, tag: "Top" }
        : slots.base
          ? { slotKey: "base", item: slots.base, tag: "Base" }
          : null;

  // Top-Right Supporting Flat-Lay Pieces (every remaining layer & accent laid out individually)
  const rightTopPieces: RightPiece[] = useMemo(() => {
    const list: RightPiece[] = [];
    if (heroUpper?.slotKey !== "mid" && slots.mid) {
      list.push({ slotKey: "mid", item: slots.mid, tag: "Mid Layer" });
    }
    if (heroUpper?.slotKey !== "base" && slots.base) {
      list.push({ slotKey: "base", item: slots.base, tag: "Base Layer" });
    }
    if (slots.headwear) {
      list.push({ slotKey: "headwear", item: slots.headwear, tag: "Headwear" });
    }
    if (activeScarf) {
      list.push({ slotKey: "scarf", item: activeScarf, tag: "Scarf" });
    }
    if (slots.belt) {
      list.push({ slotKey: "belt", item: slots.belt, tag: "Belt" });
    }
    return list;
  }, [heroUpper?.slotKey, slots.mid, slots.base, slots.headwear, activeScarf, slots.belt]);

  // Adaptive equal-track grid so 1..6 individual items ALWAYS have generous equal room (zero row collapse)
  const rightGridClass =
    rightTopPieces.length <= 1
      ? "grid-cols-1 grid-rows-1 auto-rows-fr"
      : rightTopPieces.length === 2
        ? "grid-cols-2 grid-rows-1 auto-rows-fr gap-2"
        : rightTopPieces.length <= 4
          ? "grid-cols-2 grid-rows-2 auto-rows-fr gap-2"
          : "grid-cols-3 grid-rows-2 auto-rows-fr gap-1.5";

  return (
    /* Outer Crisp White Editorial Gallery Frame (matches user reference flat-lay matte!) */
    <div className="w-full rounded-[26px] bg-white p-2.5 sm:p-3 shadow-[0_14px_38px_rgba(26,24,22,0.08)] border border-black/[0.06] select-none">
      <div
        className={`relative w-full overflow-hidden rounded-[18px] transition-colors duration-700 flex flex-col ${
          compact ? "h-[410px] sm:h-[455px]" : "h-[465px] sm:h-[530px]"
        }`}
        style={{ background: matteBg }}
      >
        {/* Minimal Top Editorial HUD */}
        <div className="relative z-30 flex items-center justify-between gap-2 px-3 pt-3 pb-1">
          {formulaTag ? (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/85 backdrop-blur-md px-2.5 py-1 text-[10.5px] font-medium tracking-tight text-[#1A1816] shadow-2xs border border-black/[0.05] max-w-[62%] truncate">
              <Sparkles className="w-3 h-3 shrink-0 text-[#8C6239]" />
              <span className="truncate">{formulaTag}</span>
            </div>
          ) : (
            <div />
          )}

          {onToggleBreakdown && layeringSteps.length > 0 && (
            <button
              type="button"
              onClick={onToggleBreakdown}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-medium backdrop-blur-md transition-all cursor-pointer border ${
                showBreakdown
                  ? "bg-[#1A1816] text-[#F5F2EC] border-[#1A1816]"
                  : "bg-white/85 text-[#1A1816] border-black/[0.05] hover:bg-white"
              }`}
            >
              <Layers className="w-3 h-3 shrink-0" />
              <span>{showBreakdown ? "Hide Recipe" : "Layer Recipe"}</span>
            </button>
          )}
        </div>

        {/* ======================== 2-COLUMN EDITORIAL FLAT-LAY CANVAS ======================== */}
        <div className="relative flex-1 grid grid-cols-12 gap-2 sm:gap-3 px-3 sm:px-5 pt-1 pb-10 min-h-0">
          {/* LEFT COLUMN (6 cols): Hero Upper Piece stacked cleanly above Bottoms */}
          <div className="col-span-6 flex flex-col gap-2.5 sm:gap-3 min-h-0">
            {/* TOP-LEFT: Hero Upper Garment (Outer -> or Mid/Base when Outer peels off) */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                {heroUpper && (
                  <motion.button
                    key={`hero-${heroUpper.item.id}`}
                    layoutId={`flatlay-${heroUpper.item.id}`}
                    type="button"
                    onClick={() => onTapSlot?.(heroUpper.slotKey)}
                    aria-label={`Swap ${heroUpper.tag}: ${heroUpper.item.name}`}
                    initial={{ opacity: 0, y: -22, scale: 0.94, rotate: -1.5 }}
                    animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, x: -44, y: -16, scale: 0.92, rotate: -4 }}
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    transition={{
                      layout: PIECE_SPRING,
                      opacity: { duration: 0.2 },
                      y: { ...PIECE_SPRING, delay: 0.1 },
                      scale: { ...PIECE_SPRING, delay: 0.1 },
                      rotate: { ...PIECE_SPRING, delay: 0.1 },
                    }}
                    className="group relative h-full w-full flex items-center justify-center p-1 cursor-pointer focus:outline-none"
                  >
                    <img
                      src={heroUpper.item.image}
                      alt={heroUpper.item.name}
                      draggable={false}
                      className="max-h-full max-w-full object-contain drop-shadow-[0_14px_18px_rgba(24,22,20,0.16)]"
                    />
                    <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-0 inset-x-0 flex justify-center">
                      <span className="rounded-full bg-[#1A1816]/85 px-2 py-0.5 text-[9.5px] font-medium text-white truncate max-w-full">
                        {heroUpper.item.name}
                      </span>
                    </span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* BOTTOM-LEFT: Pants / Bottom-Up Foundation */}
            <div className="relative flex-[1.12] min-h-0 flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                <motion.button
                  key={`bottom-${slots.bottom.id}`}
                  layoutId={`flatlay-${slots.bottom.id}`}
                  type="button"
                  onClick={() => onTapSlot?.("bottom")}
                  aria-label={`Swap bottoms: ${slots.bottom.name}`}
                  initial={{ opacity: 0, y: 26, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 20, scale: 0.94 }}
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{
                    layout: PIECE_SPRING,
                    opacity: { duration: 0.18 },
                    y: { ...PIECE_SPRING, delay: 0.02 },
                    scale: { ...PIECE_SPRING, delay: 0.02 },
                  }}
                  className="group relative h-full w-full flex items-center justify-center p-1 cursor-pointer focus:outline-none"
                >
                  <img
                    src={slots.bottom.image}
                    alt={slots.bottom.name}
                    draggable={false}
                    className="max-h-full max-w-full object-contain drop-shadow-[0_14px_18px_rgba(24,22,20,0.15)]"
                  />
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-0 inset-x-0 flex justify-center">
                    <span className="rounded-full bg-[#1A1816]/85 px-2 py-0.5 text-[9.5px] font-medium text-white truncate max-w-full">
                      {slots.bottom.name}
                    </span>
                  </span>
                </motion.button>
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT COLUMN (6 cols): Individual Inner Layers & Accessories above Shoes */}
          <div className="col-span-6 flex flex-col gap-2.5 sm:gap-3 min-h-0">
            {/* TOP-RIGHT: Supporting Layers / Cap / Scarf / Belt laid cleanly flat */}
            <div className={`relative flex-[1.22] min-h-0 overflow-hidden grid ${rightGridClass} place-items-center`}>
              <AnimatePresence mode="popLayout">
                {rightTopPieces.length > 0 ? (
                  rightTopPieces.map((piece, idx) => (
                    <motion.button
                      key={`${piece.slotKey}-${piece.item.id}`}
                      layoutId={`flatlay-${piece.item.id}`}
                      type="button"
                      onClick={() => onTapSlot?.(piece.slotKey)}
                      aria-label={`Swap ${piece.tag}: ${piece.item.name}`}
                      initial={{ opacity: 0, scale: 0.88, y: -14, rotate: idx % 2 === 0 ? 1.5 : -1.5 }}
                      animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                      exit={{ opacity: 0, scale: 0.86, y: -12 }}
                      whileHover={{ scale: 1.05, y: -2 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{
                        layout: PIECE_SPRING,
                        opacity: { duration: 0.18, delay: 0.04 * idx },
                        y: { ...PIECE_SPRING, delay: 0.08 + idx * 0.04 },
                        scale: { ...PIECE_SPRING, delay: 0.08 + idx * 0.04 },
                        rotate: { ...PIECE_SPRING, delay: 0.08 + idx * 0.04 },
                      }}
                      className="group relative h-full w-full min-h-0 min-w-0 overflow-hidden flex items-center justify-center p-1 cursor-pointer focus:outline-none"
                    >
                      <img
                        src={piece.item.image}
                        alt={piece.item.name}
                        draggable={false}
                        className={`object-contain drop-shadow-[0_10px_14px_rgba(24,22,20,0.14)] ${
                          piece.slotKey === "belt"
                            ? "max-h-[86%] max-w-full"
                            : rightTopPieces.length === 1
                              ? "max-h-[84%] max-w-[88%]"
                              : "max-h-[92%] max-w-[94%]"
                        }`}
                      />
                      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-0 inset-x-0 flex justify-center">
                        <span className="rounded-full bg-[#1A1816]/85 px-2 py-0.5 text-[9px] font-medium text-white truncate max-w-full">
                          {piece.item.name}
                        </span>
                      </span>
                    </motion.button>
                  ))
                ) : (
                  <motion.button
                    key="empty-accent"
                    type="button"
                    onClick={() => onTapSlot?.("headwear")}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 px-4 py-6 text-[11px] text-[#9E968B] hover:border-black/30 hover:text-[#6B655D] transition-colors cursor-pointer"
                  >
                    <span>+ Add layer or cap</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* BOTTOM-RIGHT: Footwear — bold, sculptural studio shot beside the pants */}
            <div className="relative flex-[0.9] min-h-0 flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                <motion.button
                  key={`shoe-${slots.shoe.id}`}
                  layoutId={`flatlay-${slots.shoe.id}`}
                  type="button"
                  onClick={() => onTapSlot?.("shoe")}
                  aria-label={`Swap shoes: ${slots.shoe.name}`}
                  initial={{ opacity: 0, x: 24, scale: 0.92 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 20, scale: 0.92 }}
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{
                    layout: PIECE_SPRING,
                    opacity: { duration: 0.18 },
                    x: { ...PIECE_SPRING, delay: 0.16 },
                    scale: { ...PIECE_SPRING, delay: 0.16 },
                  }}
                  className="group relative h-full w-full flex items-center justify-center p-2 cursor-pointer focus:outline-none"
                >
                  <img
                    src={slots.shoe.image}
                    alt={slots.shoe.name}
                    draggable={false}
                    className="max-h-[82%] max-w-[88%] object-contain drop-shadow-[0_14px_16px_rgba(24,22,20,0.2)]"
                  />
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-0 inset-x-0 flex justify-center">
                    <span className="rounded-full bg-[#1A1816]/85 px-2 py-0.5 text-[9.5px] font-medium text-white truncate max-w-full">
                      {slots.shoe.name}
                    </span>
                  </span>
                </motion.button>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Bottom Microclimate Hint Pill */}
        {microclimateHint && !showBreakdown && (
          <div className="pointer-events-none absolute bottom-2.5 inset-x-3 z-30 flex justify-center">
            <div className="rounded-full bg-white/88 backdrop-blur-md px-3 py-1 text-[10.5px] font-medium text-[#3B2B22] shadow-2xs border border-black/[0.05] truncate max-w-full">
              {microclimateHint}
            </div>
          </div>
        )}

        {/* WeatherFit-Style Bottom-Up Layering Recipe Overlay */}
        <AnimatePresence>
          {showBreakdown && layeringSteps.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="absolute inset-x-3 bottom-3 z-40 rounded-2xl bg-[#1A1816]/92 backdrop-blur-lg p-4 text-[#F5F2EC] shadow-xl border border-white/10"
            >
              <p className="text-[10px] uppercase tracking-[0.14em] text-[#D2B496] font-semibold mb-2">
                Bottom-Up Layering Recipe · 5&apos;8&quot; DS Fit
              </p>
              <ul className="space-y-1.5 text-[12px] leading-snug text-white/92">
                {layeringSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
