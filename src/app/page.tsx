"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CloudSun, Grid3X3 } from "lucide-react";
import { TodayView } from "@/components/TodayView";
import { TravelSudokuView } from "@/components/TravelSudokuView";

type Tab = "today" | "travel";

export default function HomePage() {
  const [tab, setTab] = useState<Tab>("today");

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Minimal Editorial Top Header */}
      <header className="sticky top-0 z-40 bg-[#F5F2EC]/85 backdrop-blur-lg border-b border-black/[0.06]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-serif text-[26px] tracking-tight text-[#1A1816] leading-none">
              Atelier Shrey
            </h1>
            <span className="text-[11px] text-[#6B655D] hidden sm:inline">
              5&apos;8&quot; · SF Microclimate · 106 Pieces
            </span>
          </div>

          {/* Desktop 2-Tab Segmented Switch */}
          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-1 rounded-full bg-white/80 p-1 border border-black/[0.07] shadow-xs"
          >
            {(
              [
                { id: "today" as Tab, label: "Today", icon: CloudSun },
                { id: "travel" as Tab, label: "Sudoku Travel", icon: Grid3X3 },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active ? "text-[#F5F2EC]" : "text-[#6B655D] hover:text-[#1A1816]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-pill"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#1A1816] z-0"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact mobile badge */}
          <span className="sm:hidden text-[11px] font-medium text-[#6B655D]">
            106 pieces
          </span>
        </div>
      </header>

      {/* Main Active View */}
      <main className="flex-1 pt-3.5 sm:pt-5">
        <AnimatePresence mode="wait">
          {tab === "today" ? (
            <motion.div
              key="today"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <TodayView />
            </motion.div>
          ) : (
            <motion.div
              key="travel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <TravelSudokuView />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Ergonomic Floating Bottom Pill Dock for Phone (Hidden on Desktop) */}
      <nav
        aria-label="Mobile navigation"
        className="sm:hidden fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4"
      >
        <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-[#1A1816]/92 backdrop-blur-xl p-1.5 shadow-[0_12px_32px_rgba(26,24,22,0.28)] border border-white/10">
          {(
            [
              { id: "today" as Tab, label: "Today", icon: CloudSun },
              { id: "travel" as Tab, label: "Sudoku Travel", icon: Grid3X3 },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`relative inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active ? "text-[#1A1816]" : "text-white/75 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#F5F2EC] z-0"
                  />
                )}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
