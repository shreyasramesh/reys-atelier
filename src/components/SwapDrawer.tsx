"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { WardrobeItem } from "@/lib/types";

interface SwapDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  items: WardrobeItem[];
  selectedId: string | null;
  allowClear?: boolean;
  onSelect: (item: WardrobeItem | null) => void;
  onClose: () => void;
}

export function SwapDrawer({
  open,
  title,
  subtitle,
  items,
  selectedId,
  allowClear = false,
  onSelect,
  onClose,
}: SwapDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-x-0 bottom-0 z-[80] mx-auto max-w-xl rounded-t-[28px] bg-[#FAF8F4] shadow-2xl border-t border-black/10 max-h-[78dvh] flex flex-col"
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-2.5 pb-1">
              <div className="h-1 w-10 rounded-full bg-black/15" />
            </div>

            <div className="flex items-start justify-between px-5 pt-2 pb-3 border-b border-black/[0.06]">
              <div>
                <h3 className="font-serif text-xl text-[#1A1816] leading-tight">
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-xs text-[#6B655D] mt-0.5">{subtitle}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {allowClear && selectedId && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(null);
                      onClose();
                    }}
                    className="rounded-full border border-black/15 px-3 py-1 text-xs font-medium text-[#6B655D] hover:bg-black/5 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close picker"
                  className="rounded-full p-1.5 text-[#6B655D] hover:bg-black/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-4 grid grid-cols-3 sm:grid-cols-4 gap-2.5 pb-8">
              {items.map((item) => {
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className={`relative flex flex-col items-center rounded-2xl p-2.5 text-left transition-all cursor-pointer border ${
                      isSelected
                        ? "bg-white border-[#3B2B22] ring-1 ring-[#3B2B22] shadow-sm"
                        : "bg-white/75 border-black/[0.06] hover:bg-white hover:border-black/15"
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#3B2B22] text-white">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <div className="h-24 w-full flex items-center justify-center p-1.5 rounded-xl bg-[#EFECE5]/80">
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain drop-shadow-[0_3px_5px_rgba(0,0,0,0.12)]"
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-[#1A1816] line-clamp-2 text-center leading-tight">
                      {item.name}
                    </p>
                    {item.pantFoundation && (
                      <span className="mt-1 text-[9px] uppercase tracking-wider text-[#6B655D] bg-[#F1ECE4] px-1.5 py-0.5 rounded-full">
                        {item.pantFoundation}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
