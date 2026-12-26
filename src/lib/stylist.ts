import { WARDROBE, WARDROBE_BY_ID } from "@/data/wardrobe";
import {
  ColorGroup,
  ComfortBias,
  OutfitSlots,
  PantFoundation,
  StyledLook,
  TimeSlot,
  Vibe,
  WardrobeItem,
  WeatherSlotData,
} from "./types";

// Color harmony matrix tuned for warm wheatish Indian skin tone & 2027 DS Styling
const HARMONY: Record<ColorGroup, ColorGroup[]> = {
  black: ["white", "cream_beige", "camel", "olive", "charcoal", "light_gray", "brown", "burgundy", "cobalt_blue", "black"],
  charcoal: ["white", "cream_beige", "black", "navy", "olive", "brown", "burgundy", "cobalt_blue", "camel", "light_gray"],
  light_gray: ["black", "charcoal", "navy", "white", "burgundy", "olive", "brown", "cobalt_blue"],
  white: ["black", "navy", "olive", "brown", "camel", "charcoal", "cream_beige", "burgundy", "cobalt_blue", "light_gray"],
  cream_beige: ["olive", "navy", "brown", "black", "camel", "burgundy", "cobalt_blue", "charcoal", "white", "lavender"],
  brown: ["cream_beige", "white", "olive", "black", "navy", "charcoal", "cobalt_blue", "camel", "burgundy"],
  camel: ["black", "navy", "cream_beige", "white", "charcoal", "brown", "olive"],
  olive: ["cream_beige", "white", "navy", "black", "brown", "charcoal", "camel"],
  navy: ["cream_beige", "white", "olive", "brown", "camel", "burgundy", "light_gray", "charcoal", "black", "navy"],
  cobalt_blue: ["cream_beige", "white", "brown", "black", "charcoal", "navy"],
  burgundy: ["navy", "black", "charcoal", "cream_beige", "white", "brown", "light_gray"],
  lavender: ["charcoal", "black", "cream_beige", "navy", "white"],
  teal: ["black", "charcoal", "cream_beige", "white", "navy"],
};

export function colorsHarmonize(a: ColorGroup, b: ColorGroup): boolean {
  return HARMONY[a]?.includes(b) ?? false;
}

export function colorPairScore(a: ColorGroup, b: ColorGroup): number {
  const list = HARMONY[a];
  if (!list) return 0;
  const idx = list.indexOf(b);
  if (idx === -1) return -4;
  // Earlier entries in HARMONY are signature DS pairings
  return idx < 3 ? 4 : idx < 6 ? 2.5 : 1.5;
}

export function getEffectiveTemp(weather: WeatherSlotData, bias: ComfortBias): number {
  // Uses Open-Meteo "Feels Like" (apparent_temperature in °C), which already factors in wind chill & humidity,
  // shifted ±3°C by personal comfort preference (Run Cold / Neutral / Run Warm).
  const rainPenalty = weather.isRainy ? 1 : 0;
  return weather.feelsLikeC + bias * 3 - rainPenalty;
}

export type LayerTier = "cold_3layer" | "sf_3layer" | "mild_2layer" | "warm_1layer";

export function getLayerTier(effectiveTempC: number): LayerTier {
  if (effectiveTempC <= 10) return "cold_3layer";
  if (effectiveTempC <= 16) return "sf_3layer";
  if (effectiveTempC <= 21) return "mild_2layer";
  return "warm_1layer";
}

function isPatterned(item: WardrobeItem | null | undefined): boolean {
  if (!item) return false;
  return item.pattern !== "solid_color" && item.pattern !== "herringbone";
}

function chooseBelt(shoe: WardrobeItem, bottom: WardrobeItem, vibe: Vibe): WardrobeItem | null {
  const blackBelt = WARDROBE_BY_ID["cl_ce13zskv3f"];
  const darkBrownBelt = WARDROBE_BY_ID["cl_sxre6epprk"];
  const cognacBelt = WARDROBE_BY_ID["cl_y4nvr6xrrx"];
  if (vibe === "cozy_layered" && bottom.pantFoundation === "textured" && bottom.category === "cargo_pants") {
    return null;
  }
  if (shoe.colorGroup === "black" || shoe.colorGroup === "charcoal" || shoe.colorGroup === "navy") {
    return blackBelt ?? null;
  }
  if (shoe.colorGroup === "camel") {
    return cognacBelt ?? darkBrownBelt ?? null;
  }
  if (shoe.colorGroup === "brown" || shoe.colorGroup === "olive") {
    return darkBrownBelt ?? cognacBelt ?? null;
  }
  // White sneakers or beige derbies -> match bottom darkness
  if (bottom.colorGroup === "black" || bottom.colorGroup === "charcoal" || bottom.colorGroup === "navy") {
    return blackBelt ?? null;
  }
  return darkBrownBelt ?? blackBelt ?? null;
}

function chooseHeadwear(
  outer: WardrobeItem | null,
  bottom: WardrobeItem,
  vibe: Vibe,
  weather: WeatherSlotData
): WardrobeItem | null {
  // Never force a cap in formal/evening or smart work unless explicitly swapped in by user
  if (vibe === "smart_work" || vibe === "elevated_evening") return null;
  const nyBlack = WARDROBE_BY_ID["cl_ff5xvfstap"];
  const tokyoCream = WARDROBE_BY_ID["cl_kcee65pgzm"];

  // DS signature: cream cap with black overcoat, or black NY cap with brown/navy jacket
  if (outer?.colorGroup === "black" || outer?.colorGroup === "navy") {
    return tokyoCream ?? nyBlack ?? null;
  }
  if (outer?.colorGroup === "brown" || outer?.colorGroup === "olive" || outer?.colorGroup === "camel") {
    return nyBlack ?? null;
  }
  if (weather.condition === "Clear" && bottom.colorGroup !== "black") {
    return nyBlack ?? null;
  }
  return null;
}

function chooseScarf(
  outer: WardrobeItem | null,
  effectiveTempC: number,
  vibe: Vibe
): WardrobeItem | null {
  if (effectiveTempC > 8 || !outer) return null;
  if (vibe === "sf_casual" && effectiveTempC > 6) return null;
  const muffler = WARDROBE_BY_ID["cl_1qd0mwzaxe"];
  if (!muffler) return null;
  if (isPatterned(outer)) return null;
  return muffler;
}

function pickBestPeekTee(mid: WardrobeItem | null, outer: WardrobeItem | null): WardrobeItem {
  const cosWhite = WARDROBE_BY_ID["cl_v4x8x91c03"];
  const uniqloWhite = WARDROBE_BY_ID["cl_epyt2f6hrg"];
  const creamRinger = WARDROBE_BY_ID["cl_vztmvdkvkt"];
  const blackCos = WARDROBE_BY_ID["cl_0e2f975as6"];

  // If outer or mid is cream/white, avoid white-on-white clash; use charcoal/black or crisp white cleanly
  if (mid?.colorGroup === "white") {
    return blackCos ?? cosWhite;
  }
  if (outer?.colorGroup === "camel" && mid?.colorGroup === "black") {
    return cosWhite ?? uniqloWhite;
  }
  if (mid?.colorGroup === "olive" || mid?.colorGroup === "brown") {
    return creamRinger && mid.category === "shirt" ? cosWhite : cosWhite ?? uniqloWhite;
  }
  return cosWhite ?? uniqloWhite;
}

function formalityBounds(vibe: Vibe): [number, number] {
  switch (vibe) {
    case "smart_work":
      return [3, 5];
    case "elevated_evening":
      return [3, 5];
    case "cozy_layered":
      return [1, 3];
    case "sf_casual":
    default:
      return [1, 4];
  }
}

function buildStylistNote(
  slots: OutfitSlots,
  weather: WeatherSlotData,
  tucked: boolean,
  formulaTag: string
): { note: string; steps: string[] } {
  const steps: string[] = [];
  const pLabel = slots.bottom.pantFoundation
    ? {
        jeans: "Denim foundation",
        chino: "Chino foundation",
        pleated: "Pleated trouser foundation",
        textured: "Textured pant foundation",
      }[slots.bottom.pantFoundation]
    : "Bottom-up foundation";

  steps.push(`1. Start bottom-up: ${slots.bottom.name} (${pLabel}).`);

  if (slots.base && slots.mid) {
    steps.push(
      `2. Layer ${slots.base.name} underneath${tucked ? " (tucked)" : ""} so the crisp collar peeks out beneath ${slots.mid.name}.`
    );
  } else if (slots.mid) {
    steps.push(
      `2. Pair with ${slots.mid.name}${tucked ? " cleanly tucked for 1/3–2/3 leg elongation" : ""}.`
    );
  } else if (slots.base) {
    steps.push(`2. Keep the base crisp with ${slots.base.name}${tucked ? " (lightly tucked)" : ""}.`);
  }

  if (slots.outer) {
    const propNote =
      slots.outer.proportion === "cropped"
        ? " — cropped hit preserves 1/3–2/3 proportions for 5'8\""
        : slots.outer.proportion === "long"
          ? " — long vertical column elongates your frame"
          : "";
    steps.push(`3. Frame with ${slots.outer.name}${propNote}.`);
  }

  const accParts = [slots.shoe.name];
  if (slots.belt) accParts.push(slots.belt.name);
  if (slots.scarf) accParts.push(slots.scarf.name);
  if (slots.headwear) accParts.push(slots.headwear.name);
  steps.push(`${slots.outer ? "4" : "3"}. Ground with ${accParts.join(" + ")}.`);

  const weatherCue = weather.isRainy
    ? `Rain-ready footwear (${weather.precipProb}% precip).`
    : weather.isWindy
      ? `Built for ${weather.feelsLikeC}°C feels-like & ${weather.windMph} mph SF breeze.`
      : `Layered for ${weather.feelsLikeC}°C feels-like.`;

  const sandwich =
    slots.outer && slots.outer.colorGroup === slots.shoe.colorGroup
      ? "Color-sandwiched outer & shoe."
      : slots.outer?.proportion === "cropped" || tucked
        ? "1/3–2/3 silhouette for 5'8\"."
        : "Warm tonal palette for wheatish skin.";

  return {
    note: `${formulaTag} • ${sandwich} ${weatherCue}`,
    steps,
  };
}

// Curated signature 2027 DS Styling blueprints using Shrey's exact IDs, filtered & adapted dynamically
interface CuratedSeed {
  title: string;
  formulaTag: string;
  vibes: Vibe[];
  tiers: LayerTier[];
  bottomId: string;
  baseId?: string;
  midId?: string;
  outerId?: string;
  shoeId: string;
  headwearId?: string;
  tucked: boolean;
}

const DS_SIGNATURES: CuratedSeed[] = [
  {
    title: "DS #1 · Cropped Navy & Olive",
    formulaTag: "1/3–2/3 Cropped Workwear",
    vibes: ["sf_casual", "smart_work", "cozy_layered"],
    tiers: ["cold_3layer", "sf_3layer", "mild_2layer"],
    bottomId: "cl_jjzq8sjhrp", // Madewell Olive Utility Cargo
    baseId: "cl_v4x8x91c03", // COS White Tee
    outerId: "cl_wr22sr96h5", // Taylor Stitch Navy Wool Shacket
    shoeId: "cl_1w5x49g5rd", // Josepht Dark Brown Chelsea Boots
    tucked: true,
  },
  {
    title: "DS #2 · Olive Field & Cream",
    formulaTag: "Earth & Cream Sandwich",
    vibes: ["sf_casual", "smart_work"],
    tiers: ["sf_3layer", "mild_2layer"],
    bottomId: "cl_zgnrpbw3v2", // Everlane Beige Cotton Chinos
    baseId: "cl_v4x8x91c03", // COS White Tee
    outerId: "cl_x9qvwwbxnh", // Oak + Fort Dark Olive Zip Jacket
    shoeId: "cl_vkmns5xa72", // ADYRO White Leather Sneakers
    tucked: true,
  },
  {
    title: "DS #8 · Camel Coat over Black Column",
    formulaTag: "Monochrome Column + Statement Coat",
    vibes: ["elevated_evening", "smart_work", "cozy_layered"],
    tiers: ["cold_3layer", "sf_3layer"],
    bottomId: "cl_qafaq9j6p7", // Oak + Fort Black Wide Trousers
    baseId: "cl_v4x8x91c03", // COS White Tee (collar peek)
    midId: "cl_wphqxp1f37", // Uniqlo Black Wool Crewneck
    outerId: "cl_p4yhsr7q2s", // H&M Camel Wool Overcoat
    shoeId: "cl_8e6mr6gpp9", // Black Leather Penny Loafers
    tucked: false,
  },
  {
    title: "DS #3 · Black Peacoat & Cream Cap",
    formulaTag: "Elongated Dark Column",
    vibes: ["sf_casual", "elevated_evening", "cozy_layered"],
    tiers: ["cold_3layer", "sf_3layer"],
    bottomId: "cl_zex9cnqkwv", // Everlane Black Straight Jeans
    baseId: "cl_v4x8x91c03",
    midId: "cl_kyzm6ygmtv", // Uniqlo Heather Gray Merino Knit
    outerId: "cl_y3v32z81ms", // Joseph Abboud Black Wool Peacoat
    shoeId: "cl_1w5x49g5rd", // Josepht Chelsea Boots
    headwearId: "cl_kcee65pgzm", // Cream Tokyo Cap
    tucked: false,
  },
  {
    title: "DS #9 · Cobalt Knit & Ivory Pleats",
    formulaTag: "Controlled Color Pop + White Peek",
    vibes: ["smart_work", "elevated_evening", "sf_casual"],
    tiers: ["sf_3layer", "mild_2layer"],
    bottomId: "cl_yghwjdxb6y", // Zara Cream Relaxed Pleated Trousers
    baseId: "cl_v4x8x91c03", // White peek at collar
    midId: "cl_e2jtj5xmvm", // Frankie Shop Cobalt Wool Sweater
    shoeId: "cl_8e6mr6gpp9", // Black Leather Penny Loafers
    tucked: false,
  },
  {
    title: "DS #10 · Burgundy Knit & Deep Navy",
    formulaTag: "Rich Tonal Contrast",
    vibes: ["smart_work", "elevated_evening", "cozy_layered"],
    tiers: ["cold_3layer", "sf_3layer", "mild_2layer"],
    bottomId: "cl_kk1bs1k133", // Taylor Stitch Deep Navy Denim
    baseId: "cl_v4x8x91c03",
    midId: "cl_kznfq4kdak", // Madewell Deep Burgundy Sweater
    outerId: "cl_y3v32z81ms", // Black Peacoat (auto-peels in mild)
    shoeId: "cl_8e6mr6gpp9", // Black Loafers
    tucked: false,
  },
  {
    title: "DS #7 · Black Crewneck & White Peek",
    formulaTag: "Crisp Collar Peek + Warm Taupe",
    vibes: ["smart_work", "sf_casual", "cozy_layered"],
    tiers: ["sf_3layer", "mild_2layer"],
    bottomId: "cl_4nt4qeyww6", // Uniqlo Dark Brown Wool Herringbone Pants
    baseId: "cl_epyt2f6hrg", // Uniqlo Heavyweight White Tee
    midId: "cl_wphqxp1f37", // Uniqlo Black Wool Crewneck
    outerId: "cl_t73na4t6ns", // Black Leather Collared Jacket
    shoeId: "cl_8e6mr6gpp9", // Black Penny Loafers
    tucked: false,
  },
  {
    title: "DS #6 · Warm Brown Fleece & Navy Denim",
    formulaTag: "Cropped Warm Earth Layer",
    vibes: ["sf_casual", "cozy_layered"],
    tiers: ["cold_3layer", "sf_3layer"],
    bottomId: "cl_kk1bs1k133", // Taylor Stitch Navy Denim
    baseId: "cl_v4x8x91c03",
    midId: "cl_1v25va0a1p", // Simon Carter Navy Shirt
    outerId: "cl_98z5hj0hyh", // Banana Republic Warm Brown Fleece
    shoeId: "cl_8kcd582p3a", // COS Brown Suede Sneakers
    headwearId: "cl_ff5xvfstap", // New Era Black NY Cap
    tucked: true,
  },
  {
    title: "DS #11 · Striped Overshirt & Black Denim",
    formulaTag: "Open Overshirt + White Tee",
    vibes: ["sf_casual", "smart_work"],
    tiers: ["mild_2layer", "sf_3layer"],
    bottomId: "cl_zex9cnqkwv", // Everlane Black Jeans
    baseId: "cl_v4x8x91c03", // COS White Tee
    midId: "cl_5b5z3gwzvd", // Calvin Klein Striped Boxy Overshirt
    shoeId: "cl_8e6mr6gpp9", // Black Penny Loafers
    tucked: true,
  },
  {
    title: "DS #14 · Dark Plaid & Tailored Black",
    formulaTag: "Tucked Flannel + Pleated Line",
    vibes: ["smart_work", "elevated_evening", "sf_casual"],
    tiers: ["mild_2layer", "sf_3layer"],
    bottomId: "cl_0d9mzt5q8w", // Abercrombie Black Loose Trousers
    baseId: "cl_v4x8x91c03",
    midId: "cl_8m44azj9v6", // Banana Republic Black Plaid Shirt
    outerId: "cl_t73na4t6ns", // Black Leather Jacket
    shoeId: "cl_8e6mr6gpp9",
    tucked: true,
  },
  {
    title: "DS #13 · Navy Knit & Beige Linen",
    formulaTag: "Warm-Day 1/3–2/3 Tucked",
    vibes: ["sf_casual", "smart_work", "elevated_evening"],
    tiers: ["warm_1layer", "mild_2layer"],
    bottomId: "cl_53qq5zvjag", // Banana Republic Beige Linen Trousers
    midId: "cl_61a4mn3vd7", // Lululemon Navy Polo
    shoeId: "cl_0x5p5mpb74", // NANA Brown Leather Sandals (swapped if rainy/cool)
    tucked: true,
  },
  {
    title: "DS #4 · Earth Knit Polo & Olive Pants",
    formulaTag: "Monochrome Earth Tones",
    vibes: ["sf_casual", "smart_work"],
    tiers: ["warm_1layer", "mild_2layer"],
    bottomId: "cl_dwhq8jqdg6", // BR Dark Olive Chinos
    midId: "cl_cp32x1gwcc", // BR Cream Knit Polo
    outerId: "cl_829jzbp6r6", // Madewell Olive Knit Cardigan (in mild)
    shoeId: "cl_1w5x49g5rd", // Dark Brown Chelsea Boots
    tucked: true,
  },
  {
    title: "DS #15 · Charcoal Knit & Brown Herringbone",
    formulaTag: "Textured Tailoring + Earth Base",
    vibes: ["smart_work", "elevated_evening", "cozy_layered"],
    tiers: ["cold_3layer", "sf_3layer", "mild_2layer"],
    bottomId: "cl_ef4h3ke0ay", // Dark Brown Wool Herringbone Trousers
    baseId: "cl_v4x8x91c03",
    midId: "cl_68afxc293h", // Uniqlo Charcoal Wool Crewneck
    outerId: "cl_p4yhsr7q2s", // H&M Camel Overcoat (cold)
    shoeId: "cl_1w5x49g5rd", // Josepht Dark Brown Chelsea Boots
    tucked: false,
  },
];

function hydrateSeed(
  seed: CuratedSeed,
  weather: WeatherSlotData,
  tier: LayerTier,
  vibe: Vibe,
  effectiveTemp: number
): StyledLook | null {
  const bottom = WARDROBE_BY_ID[seed.bottomId];
  let shoe = WARDROBE_BY_ID[seed.shoeId];
  if (!bottom || !shoe) return null;

  // Rain/cold footwear safety override (Feels-Like °C)
  if ((weather.isRainy || effectiveTemp < 19) && !shoe.rainFriendly && shoe.warmth === 0) {
    shoe = WARDROBE_BY_ID["cl_1w5x49g5rd"] ?? WARDROBE_BY_ID["cl_8e6mr6gpp9"] ?? shoe;
  } else if (weather.isRainy && !shoe.rainFriendly) {
    shoe =
      shoe.colorGroup === "white" || shoe.formality <= 2
        ? WARDROBE_BY_ID["cl_95pz0s96rq"] ?? shoe
        : WARDROBE_BY_ID["cl_1w5x49g5rd"] ?? WARDROBE_BY_ID["cl_8e6mr6gpp9"] ?? shoe;
  }

  const base = seed.baseId ? WARDROBE_BY_ID[seed.baseId] ?? null : null;
  const mid = seed.midId ? WARDROBE_BY_ID[seed.midId] ?? null : null;
  let outer = seed.outerId ? WARDROBE_BY_ID[seed.outerId] ?? null : null;

  // Calibrate outer layer to exact tier
  if (tier === "warm_1layer") {
    outer = null;
  } else if (tier === "mild_2layer" && mid && outer && outer.warmth >= 4) {
    outer = null;
  } else if (tier === "cold_3layer" && !outer) {
    // Add matching coat/jacket for cold weather
    const fallbackOuter =
      bottom.colorGroup === "black" || bottom.colorGroup === "brown"
        ? WARDROBE_BY_ID["cl_p4yhsr7q2s"]
        : WARDROBE_BY_ID["cl_y3v32z81ms"];
    outer = fallbackOuter ?? null;
  }

  const belt = chooseBelt(shoe, bottom, vibe);
  const headwear =
    seed.headwearId && vibe !== "smart_work" && vibe !== "elevated_evening"
      ? WARDROBE_BY_ID[seed.headwearId] ?? null
      : null;
  const scarf = chooseScarf(outer, effectiveTemp, vibe);

  const slots: OutfitSlots = {
    base,
    mid,
    outer,
    bottom,
    shoe,
    belt,
    headwear,
    scarf,
  };

  const { note, steps } = buildStylistNote(slots, weather, seed.tucked, seed.formulaTag);

  return {
    id: `seed-${seed.bottomId}-${seed.midId ?? "nomid"}-${seed.outerId ?? "noout"}`,
    title: seed.title,
    formulaTag: seed.formulaTag,
    slots,
    stylistNote: note,
    layeringSteps: steps,
    score: 98,
    tucked: seed.tucked,
  };
}

/**
 * Generates ranked daily looks strictly built BOTTOM-UP (@maddygstyle)
 * with 2027 DS Styling layering & SF weather calibration.
 */
export function generateDailyLooks(params: {
  weather: WeatherSlotData;
  vibe: Vibe;
  comfortBias: ComfortBias;
  pantFoundation: PantFoundation | "all";
}): StyledLook[] {
  const { weather, vibe, comfortBias, pantFoundation } = params;
  const effectiveTemp = getEffectiveTemp(weather, comfortBias);
  const tier = getLayerTier(effectiveTemp);
  const [minForm, maxForm] = formalityBounds(vibe);

  const results: StyledLook[] = [];
  const seenKeys = new Set<string>();

  // 1. Hydrate matching curated 2027 DS Styling signatures first
  for (const seed of DS_SIGNATURES) {
    const bottom = WARDROBE_BY_ID[seed.bottomId];
    if (!bottom) continue;
    if (pantFoundation !== "all" && bottom.pantFoundation !== pantFoundation) continue;
    if (!seed.vibes.includes(vibe)) continue;
    if (!seed.tiers.includes(tier)) continue;

    const look = hydrateSeed(seed, weather, tier, vibe, effectiveTemp);
    if (look) {
      const key = `${look.slots.bottom.id}:${look.slots.mid?.id ?? ""}:${look.slots.outer?.id ?? ""}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        results.push(look);
      }
    }
  }

  // 2. Dynamic Bottom-Up Generator (@maddygstyle: Pants -> Top/Mid -> Outer -> Shoe -> Belt)
  const allBottoms = WARDROBE.filter((i) => {
    if (i.role !== "bottom") return false;
    if (pantFoundation !== "all" && i.pantFoundation !== pantFoundation) return false;
    if (effectiveTemp <= 12 && i.warmth <= 1) return false; // no linen when feels-like <= 12°C
    if (effectiveTemp >= 23 && i.warmth >= 4) return false; // no wool herringbone when feels-like >= 23°C
    return i.formality >= minForm - 1 && i.formality <= maxForm + 1;
  });

  const allOuters = WARDROBE.filter((i) => {
    if (i.role !== "outer") return false;
    if (tier === "warm_1layer") return false;
    if (tier === "cold_3layer") return i.warmth >= 3;
    if (tier === "sf_3layer") return i.warmth >= 2 && i.warmth <= 5;
    return i.warmth <= 3; // mild_2layer
  });

  const allMids = WARDROBE.filter((i) => {
    if (i.role !== "mid") return false;
    if (tier === "warm_1layer") return i.warmth <= 2 && i.category !== "sweater" && i.category !== "hoodie";
    if (tier === "cold_3layer") return i.warmth >= 2;
    return i.formality >= minForm - 1 && i.formality <= maxForm + 1;
  });

  const allBases = WARDROBE.filter((i) => i.role === "base" && i.formality >= (vibe === "smart_work" ? 2 : 1));

  const allShoes = WARDROBE.filter((i) => {
    if (i.role !== "shoe") return false;
    if (effectiveTemp < 19 && i.warmth === 0) return false; // no sandals below 19°C feels-like
    if (weather.isRainy && !i.rainFriendly) return false;
    if (effectiveTemp <= 11 && i.warmth < 2) return false;
    return i.formality >= minForm - 1 && i.formality <= maxForm + 1;
  });

  const dynamicCandidates: StyledLook[] = [];

  for (const bottom of allBottoms) {
    // Score top/mid/outer pairings for this pant foundation
    const compatShoes = allShoes
      .filter((s) => colorsHarmonize(bottom.colorGroup, s.colorGroup))
      .sort((a, b) => {
        const sA = colorPairScore(bottom.colorGroup, a.colorGroup) + (a.dsArchetype ? 2 : 0) - Math.abs(a.formality - bottom.formality);
        const sB = colorPairScore(bottom.colorGroup, b.colorGroup) + (b.dsArchetype ? 2 : 0) - Math.abs(b.formality - bottom.formality);
        return sB - sA;
      });
    const bestShoe = compatShoes[0] ?? allShoes[0];
    if (!bestShoe) continue;

    if (tier === "warm_1layer") {
      // Crisp 1-layer tucked look
      const topPool = [...allMids.filter((m) => m.warmth <= 2), ...allBases.filter((b) => b.pattern === "solid_color")];
      const bestTop = topPool
        .filter((t) => colorsHarmonize(bottom.colorGroup, t.colorGroup) && !(isPatterned(bottom) && isPatterned(t)))
        .sort((a, b) => {
          const sa = colorPairScore(bottom.colorGroup, a.colorGroup) + a.skinToneScore * 0.4 + (a.tuckable ? 2 : 0) + (a.colorGroup !== bottom.colorGroup ? 1.5 : 0);
          const sb = colorPairScore(bottom.colorGroup, b.colorGroup) + b.skinToneScore * 0.4 + (b.tuckable ? 2 : 0) + (b.colorGroup !== bottom.colorGroup ? 1.5 : 0);
          return sb - sa;
        })[0];

      if (!bestTop) continue;
      const isBase = bestTop.role === "base";
      const slots: OutfitSlots = {
        base: isBase ? bestTop : null,
        mid: isBase ? null : bestTop,
        outer: null,
        bottom,
        shoe: bestShoe,
        belt: chooseBelt(bestShoe, bottom, vibe),
        headwear: chooseHeadwear(null, bottom, vibe, weather),
        scarf: null,
      };
      const formulaTag = "1/3–2/3 Tucked Warm-Day";
      const { note, steps } = buildStylistNote(slots, weather, true, formulaTag);
      dynamicCandidates.push({
        id: `dyn-warm-${bottom.id}-${bestTop.id}`,
        title: `${bestTop.colorGroup.replace("_", " ")} & ${bottom.name.split(" ").slice(-2).join(" ")}`,
        formulaTag,
        slots,
        stylistNote: note,
        layeringSteps: steps,
        score: 82 + colorPairScore(bottom.colorGroup, bestTop.colorGroup) + bestTop.skinToneScore * 0.3,
        tucked: true,
      });
    } else if (tier === "mild_2layer") {
      // Either Sweater + Peek White Tee OR Open Overshirt + White Tee OR Cropped Outer + White Tee
      const outer = allOuters
        .filter((o) => colorsHarmonize(bottom.colorGroup, o.colorGroup) && !(isPatterned(bottom) && isPatterned(o)))
        .sort((a, b) => {
          const sa =
            colorPairScore(bottom.colorGroup, a.colorGroup) +
            (a.proportion === "cropped" ? 3 : 0) +
            (a.colorGroup === bestShoe.colorGroup ? 2.5 : 0) +
            a.skinToneScore * 0.3;
          const sb =
            colorPairScore(bottom.colorGroup, b.colorGroup) +
            (b.proportion === "cropped" ? 3 : 0) +
            (b.colorGroup === bestShoe.colorGroup ? 2.5 : 0) +
            b.skinToneScore * 0.3;
          return sb - sa;
        })[0];

      const mid = allMids
        .filter((m) => (m.category === "sweater" || m.openLayerFriendly) && colorsHarmonize(bottom.colorGroup, m.colorGroup))
        .sort((a, b) => {
          const sa = colorPairScore(bottom.colorGroup, a.colorGroup) + (a.dsArchetype ? 3 : 0) + a.skinToneScore * 0.3;
          const sb = colorPairScore(bottom.colorGroup, b.colorGroup) + (b.dsArchetype ? 3 : 0) + b.skinToneScore * 0.3;
          return sb - sa;
        })[0];

      const useOuter = outer && (!mid || bottom.pantFoundation === "chino" || bottom.pantFoundation === "textured");
      const chosenMid = useOuter ? null : mid ?? null;
      const chosenOuter = useOuter ? outer : null;
      const base = pickBestPeekTee(chosenMid, chosenOuter);

      const slots: OutfitSlots = {
        base,
        mid: chosenMid,
        outer: chosenOuter,
        bottom,
        shoe: bestShoe,
        belt: chooseBelt(bestShoe, bottom, vibe),
        headwear: chooseHeadwear(chosenOuter, bottom, vibe, weather),
        scarf: null,
      };
      const formulaTag = chosenOuter
        ? "Cropped Layer + Crisp Tee"
        : chosenMid?.category === "sweater"
          ? "Knit + White Collar Peek"
          : "Open Overshirt + Peek Tee";
      const tucked = !chosenMid || chosenMid.tuckable;
      const { note, steps } = buildStylistNote(slots, weather, tucked, formulaTag);

      dynamicCandidates.push({
        id: `dyn-mild-${bottom.id}-${chosenMid?.id ?? "m"}-${chosenOuter?.id ?? "o"}`,
        title: `${(chosenOuter ?? chosenMid)?.name.split(" ").slice(0, 3).join(" ") ?? "Layered"} Fit`,
        formulaTag,
        slots,
        stylistNote: note,
        layeringSteps: steps,
        score:
          85 +
          colorPairScore(bottom.colorGroup, (chosenOuter ?? chosenMid ?? base).colorGroup) +
          (chosenOuter?.proportion === "cropped" ? 2.5 : 0),
        tucked,
      });
    } else {
      // sf_3layer or cold_3layer -> Full 3-Layer Stack
      const outer = allOuters
        .filter((o) => colorsHarmonize(bottom.colorGroup, o.colorGroup) && !(isPatterned(bottom) && isPatterned(o)))
        .sort((a, b) => {
          const sa =
            colorPairScore(bottom.colorGroup, a.colorGroup) +
            (tier === "cold_3layer" && a.warmth >= 4 ? 3 : 0) +
            (a.proportion === "cropped" || a.proportion === "long" ? 2 : 0) +
            (a.colorGroup === bestShoe.colorGroup ? 2.5 : 0) +
            a.skinToneScore * 0.3;
          const sb =
            colorPairScore(bottom.colorGroup, b.colorGroup) +
            (tier === "cold_3layer" && b.warmth >= 4 ? 3 : 0) +
            (b.proportion === "cropped" || b.proportion === "long" ? 2 : 0) +
            (b.colorGroup === bestShoe.colorGroup ? 2.5 : 0) +
            b.skinToneScore * 0.3;
          return sb - sa;
        })[0];
      if (!outer) continue;

      const mid = allMids
        .filter(
          (m) =>
            m.id !== outer.id &&
            colorsHarmonize(bottom.colorGroup, m.colorGroup) &&
            colorsHarmonize(outer.colorGroup, m.colorGroup) &&
            !(isPatterned(outer) && isPatterned(m)) &&
            !(isPatterned(bottom) && isPatterned(m)) &&
            (tier === "cold_3layer" ? m.warmth >= 2 : m.warmth <= 3)
        )
        .sort((a, b) => {
          const sa =
            colorPairScore(outer.colorGroup, a.colorGroup) +
            colorPairScore(bottom.colorGroup, a.colorGroup) +
            (a.category === "sweater" && tier === "cold_3layer" ? 3 : 0) +
            (a.openLayerFriendly && tier === "sf_3layer" ? 2 : 0);
          const sb =
            colorPairScore(outer.colorGroup, b.colorGroup) +
            colorPairScore(bottom.colorGroup, b.colorGroup) +
            (b.category === "sweater" && tier === "cold_3layer" ? 3 : 0) +
            (b.openLayerFriendly && tier === "sf_3layer" ? 2 : 0);
          return sb - sa;
        })[0];

      const base = pickBestPeekTee(mid ?? null, outer);
      const slots: OutfitSlots = {
        base,
        mid: mid ?? null,
        outer,
        bottom,
        shoe: bestShoe,
        belt: chooseBelt(bestShoe, bottom, vibe),
        headwear: chooseHeadwear(outer, bottom, vibe, weather),
        scarf: chooseScarf(outer, effectiveTemp, vibe),
      };
      const formulaTag =
        outer.proportion === "long"
          ? "3-Layer Column + Overcoat"
          : outer.proportion === "cropped"
            ? "3-Layer 1/3–2/3 Cropped"
            : "3-Layer SF Microclimate";
      const tucked = !mid || mid.tuckable;
      const { note, steps } = buildStylistNote(slots, weather, tucked, formulaTag);

      dynamicCandidates.push({
        id: `dyn-3l-${bottom.id}-${mid?.id ?? "m"}-${outer.id}`,
        title: `${outer.name.split(" ").slice(0, 3).join(" ")} · 3-Layer`,
        formulaTag,
        slots,
        stylistNote: note,
        layeringSteps: steps,
        score:
          86 +
          colorPairScore(bottom.colorGroup, outer.colorGroup) +
          (mid ? colorPairScore(outer.colorGroup, mid.colorGroup) * 0.5 : 0) +
          (outer.colorGroup === bestShoe.colorGroup ? 2 : 0),
        tucked,
      });
    }
  }

  // Deduplicate & interleave so consecutive shuffles vary pant colors & outerwear
  dynamicCandidates.sort((a, b) => b.score - a.score);
  for (const cand of dynamicCandidates) {
    const key = `${cand.slots.bottom.id}:${cand.slots.mid?.id ?? ""}:${cand.slots.outer?.id ?? ""}`;
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      results.push(cand);
    }
    if (results.length >= 14) break;
  }

  return results;
}

/**
 * WeatherFit SF Microclimate Transition:
 * Keeps the SAME core outfit (pants, shoes, base, mid) as you scrub Morning -> Midday -> Evening,
 * cleanly peeling off outerwear / scarf when SF warms up at Midday and layering them back on when fog/wind returns!
 */
export function adaptLookForTimeSlot(
  baseLook: StyledLook,
  targetSlot: TimeSlot,
  slotWeather: WeatherSlotData,
  comfortBias: ComfortBias
): {
  slots: OutfitSlots;
  peeledItems: WardrobeItem[];
  microclimateHint: string;
} {
  const eff = getEffectiveTemp(slotWeather, comfortBias);
  const slots: OutfitSlots = { ...baseLook.slots };
  const peeledItems: WardrobeItem[] = [];

  // Peel scarf above 9°C feels-like
  if (slots.scarf && eff > 9) {
    peeledItems.push(slots.scarf);
    slots.scarf = null;
  }

  // Peel outer coat/jacket at warm midday (Feels-Like °C) if we still have a mid or base underneath
  if (slots.outer && (slots.mid || slots.base)) {
    const outerDropThresholdC = slots.outer.warmth >= 4 ? 16 : 19;
    if (eff >= outerDropThresholdC) {
      peeledItems.push(slots.outer);
      slots.outer = null;
    }
  }

  // If warm (>= 23°C feels-like) and both base + mid exist, peel open overshirt/sweater too
  if (slots.mid && slots.base && eff >= 23) {
    peeledItems.push(slots.mid);
    slots.mid = null;
  }

  let microclimateHint = "";
  if (peeledItems.length > 0) {
    microclimateHint = `${slotWeather.label} (Feels ${slotWeather.feelsLikeC}°C) — peel off ${peeledItems.map((p) => p.name.split(" ").slice(-2).join(" ")).join(" & ")}`;
  } else if (slots.outer && slotWeather.isWindy) {
    microclimateHint = `${slotWeather.label} (Feels ${slotWeather.feelsLikeC}°C, ${slotWeather.windMph} mph wind) — keep outer layer on`;
  } else {
    microclimateHint = `${slotWeather.label} (Feels ${slotWeather.feelsLikeC}°C, ${slotWeather.condition}) — full stack active`;
  }

  return { slots, peeledItems, microclimateHint };
}

/**
 * Returns swap candidates for a specific slot sorted by harmony with the rest of the current outfit.
 */
export function getSwapCandidates(
  slotKey: keyof OutfitSlots,
  currentSlots: OutfitSlots
): WardrobeItem[] {
  const roleMap: Record<keyof OutfitSlots, string[]> = {
    base: ["base"],
    mid: ["mid"],
    outer: ["outer"],
    bottom: ["bottom"],
    shoe: ["shoe"],
    belt: ["belt"],
    headwear: ["headwear"],
    scarf: ["scarf"],
  };
  const allowed = roleMap[slotKey];
  const pool = WARDROBE.filter((i) => allowed.includes(i.role) || (slotKey === "base" && i.secondaryRole === "base"));

  const anchorColor =
    slotKey === "bottom"
      ? (currentSlots.outer ?? currentSlots.mid ?? currentSlots.base)?.colorGroup ?? "black"
      : currentSlots.bottom.colorGroup;

  return pool.sort((a, b) => {
    const scoreA = colorPairScore(anchorColor, a.colorGroup) + a.skinToneScore * 0.25 + (a.dsArchetype ? 1.5 : 0);
    const scoreB = colorPairScore(anchorColor, b.colorGroup) + b.skinToneScore * 0.25 + (b.dsArchetype ? 1.5 : 0);
    return scoreB - scoreA;
  });
}
