import { WARDROBE, WARDROBE_BY_ID } from "@/data/wardrobe";
import { OutfitSlots, SudokuCapsule, TripForecast, WardrobeItem } from "./types";
import { colorPairScore, colorsHarmonize } from "./stylist";

export type SudokuPalettePreset = "ds_earth" | "urban_monochrome" | "navy_cream";

export interface SudokuCell {
  row: number;
  col: number;
  kind: "top" | "layer" | "bottom";
  slotIndex: 0 | 1 | 2;
  item: WardrobeItem;
}

/**
 * Exact @ajmaldanial 3x3 Latin-Square Sudoku layout:
 *   Row 0: [ Top 0   ] [ Layer 0 ] [ Bottom 0 ]
 *   Row 1: [ Bottom 1] [ Top 1   ] [ Layer 1  ]
 *   Row 2: [ Layer 2 ] [ Bottom 2] [ Top 2    ]
 *
 * Every Row (3), every Column (3), AND the Anti-Diagonal (BL -> TR: (2,0)-(1,1)-(0,2))
 * contains exactly 1 Top + 1 Layer + 1 Bottom = complete wearable outfit!
 * Across the 9 pieces: 3 x 3 x 3 = 27 layered outfits (+ 9 unlayered = 36 total).
 */
export function buildSudokuGrid(capsule: SudokuCapsule): SudokuCell[][] {
  return [
    [
      { row: 0, col: 0, kind: "top", slotIndex: 0, item: capsule.tops[0] },
      { row: 0, col: 1, kind: "layer", slotIndex: 0, item: capsule.layers[0] },
      { row: 0, col: 2, kind: "bottom", slotIndex: 0, item: capsule.bottoms[0] },
    ],
    [
      { row: 1, col: 0, kind: "bottom", slotIndex: 1, item: capsule.bottoms[1] },
      { row: 1, col: 1, kind: "top", slotIndex: 1, item: capsule.tops[1] },
      { row: 1, col: 2, kind: "layer", slotIndex: 1, item: capsule.layers[1] },
    ],
    [
      { row: 2, col: 0, kind: "layer", slotIndex: 2, item: capsule.layers[2] },
      { row: 2, col: 1, kind: "bottom", slotIndex: 2, item: capsule.bottoms[2] },
      { row: 2, col: 2, kind: "top", slotIndex: 2, item: capsule.tops[2] },
    ],
  ];
}

export type SudokuLineKey =
  | "row-0"
  | "row-1"
  | "row-2"
  | "col-0"
  | "col-1"
  | "col-2"
  | "diag";

export const SUDOKU_LINES: Record<
  SudokuLineKey,
  { label: string; coords: [number, number][] }
> = {
  "row-0": { label: "Row 1", coords: [[0, 0], [0, 1], [0, 2]] },
  "row-1": { label: "Row 2", coords: [[1, 0], [1, 1], [1, 2]] },
  "row-2": { label: "Row 3", coords: [[2, 0], [2, 1], [2, 2]] },
  "col-0": { label: "Col 1", coords: [[0, 0], [1, 0], [2, 0]] },
  "col-1": { label: "Col 2", coords: [[0, 1], [1, 1], [2, 1]] },
  "col-2": { label: "Col 3", coords: [[0, 2], [1, 2], [2, 2]] },
  diag: { label: "Diagonal", coords: [[2, 0], [1, 1], [0, 2]] },
};

export function extractLineCombo(
  capsule: SudokuCapsule,
  line: SudokuLineKey
): { topIdx: 0 | 1 | 2; bottomIdx: 0 | 1 | 2; layerIdx: 0 | 1 | 2 } {
  const grid = buildSudokuGrid(capsule);
  const coords = SUDOKU_LINES[line].coords;
  let topIdx: 0 | 1 | 2 = 0;
  let bottomIdx: 0 | 1 | 2 = 0;
  let layerIdx: 0 | 1 | 2 = 0;
  for (const [r, c] of coords) {
    const cell = grid[r][c];
    if (cell.kind === "top") topIdx = cell.slotIndex;
    if (cell.kind === "bottom") bottomIdx = cell.slotIndex;
    if (cell.kind === "layer") layerIdx = cell.slotIndex;
  }
  return { topIdx, bottomIdx, layerIdx };
}

function resolveIds(ids: string[], fallbackRole: WardrobeItem["role"]): [WardrobeItem, WardrobeItem, WardrobeItem] {
  const found = ids.map((id) => WARDROBE_BY_ID[id]).filter(Boolean);
  if (found.length < 3) {
    const extras = WARDROBE.filter((w) => w.role === fallbackRole && !found.some((f) => f.id === w.id));
    found.push(...extras.slice(0, 3 - found.length));
  }
  return [found[0], found[1], found[2]];
}

/**
 * Builds a weather-adapted, strictly palette-harmonized 3x3 Sudoku Travel Capsule
 * from Shrey's real 106-item wardrobe, combining @ajmaldanial's 3x3 Sudoku method,
 * @maddygstyle's varied pant foundations (jeans + pleated + chino/textured), and 2027 DS Styling.
 */
export function generateSudokuCapsule(
  forecast: TripForecast,
  preset: SudokuPalettePreset = "ds_earth"
): SudokuCapsule {
  const climate = forecast.climateTag;
  const rainy = forecast.rainDays >= 2;
  const underTee = WARDROBE_BY_ID["cl_v4x8x91c03"] ?? WARDROBE.find((w) => w.role === "base")!;

  let paletteName = "DS Earth & Charcoal";
  let paletteSummary = "Black, cream, olive & chocolate brown — all 27 combos harmonize with wheatish skin.";
  let topIds: string[];
  let bottomIds: string[];
  let layerIds: string[];
  let shoeIds: [string, string];
  let beltId = "cl_ce13zskv3f"; // BR Black Leather Belt
  let headwearId: string | null = "cl_ff5xvfstap";
  let scarfId: string | null = climate === "cold" ? "cl_1qd0mwzaxe" : null;

  if (preset === "ds_earth") {
    paletteName = "DS Earth & Charcoal";
    paletteSummary = "Warm olive, chocolate brown, crisp white & black — zero clashing across all 27 looks.";
    if (climate === "cold") {
      topIds = ["cl_v4x8x91c03", "cl_t925zy5nph", "cl_kyzm6ygmtv"]; // White Tee, Charcoal Tee, Heather Gray Merino
      bottomIds = ["cl_4nt4qeyww6", "cl_qafaq9j6p7", "cl_zgnrpbw3v2"]; // Brown Herringbone, Black Wide Pleated, Beige Chino
      layerIds = ["cl_p4yhsr7q2s", "cl_wr22sr96h5", "cl_wphqxp1f37"]; // Camel Overcoat, Navy Wool Shacket, Black Wool Sweater
      shoeIds = [rainy ? "cl_95pz0s96rq" : "cl_8kcd582p3a", "cl_1w5x49g5rd"]; // Suede/Adidas Sneakers + Chelsea Boots
      beltId = "cl_sxre6epprk";
    } else if (climate === "warm") {
      topIds = ["cl_v4x8x91c03", "cl_9wgsays47j", "cl_cp32x1gwcc"]; // White Tee, Black Polo, Cream Knit Polo
      bottomIds = ["cl_53qq5zvjag", "cl_dwhq8jqdg6", "cl_zex9cnqkwv"]; // Beige Linen, Dark Olive Chino, Black Jeans
      layerIds = ["cl_f48kxjm6jy", "cl_xqap6h60ka", "cl_n7z01870ak"]; // Sage Overshirt, Olive Corduroy Shirt, White Linen Shirt
      shoeIds = ["cl_vkmns5xa72", rainy ? "cl_8e6mr6gpp9" : "cl_0x5p5mpb74"]; // ADYRO White Sneakers + NANA Sandals/Loafers
      beltId = "cl_sxre6epprk";
      headwearId = "cl_kcee65pgzm";
    } else {
      // mild_layered (SF / Tokyo / London / NYC spring-fall)
      topIds = ["cl_v4x8x91c03", "cl_da8dyvwa4m", "cl_t925zy5nph"]; // White Tee, Black Knit Polo, Charcoal Tee
      bottomIds = ["cl_jjzq8sjhrp", "cl_zgnrpbw3v2", "cl_qafaq9j6p7"]; // Olive Utility Cargo, Beige Chino, Black Wide Trousers
      layerIds = ["cl_x9qvwwbxnh", "cl_wr22sr96h5", "cl_wphqxp1f37"]; // Olive Zip Jacket, Navy Wool Shacket, Black Crewneck
      shoeIds = [rainy ? "cl_95pz0s96rq" : "cl_vkmns5xa72", "cl_1w5x49g5rd"]; // White/Adidas Sneakers + Chelsea Boots
      beltId = "cl_ce13zskv3f";
    }
  } else if (preset === "navy_cream") {
    paletteName = "Navy, Ivory & Burgundy";
    paletteSummary = "Editorial Daniel Simmons palette — deep navy, ivory pleats & rich burgundy accents.";
    if (climate === "cold") {
      topIds = ["cl_v4x8x91c03", "cl_61a4mn3vd7", "cl_0e2f975as6"]; // White Tee, Navy LS Polo, Black Tee
      bottomIds = ["cl_kk1bs1k133", "cl_yghwjdxb6y", "cl_pzqggw632h"]; // Navy Denim, Ivory Pleated, Charcoal Trousers
      layerIds = ["cl_y3v32z81ms", "cl_kznfq4kdak", "cl_98z5hj0hyh"]; // Black Peacoat, Burgundy Sweater, Brown Fleece
      shoeIds = [rainy ? "cl_v7xk619rb6" : "cl_vkmns5xa72", "cl_8e6mr6gpp9"];
      beltId = "cl_ce13zskv3f";
    } else if (climate === "warm") {
      topIds = ["cl_v4x8x91c03", "cl_cts4q7m07f", "cl_9wgsays47j"]; // White Tee, White Knit Polo, Black Polo
      bottomIds = ["cl_yghwjdxb6y", "cl_kk1bs1k133", "cl_01hcpy706f"]; // Ivory Trousers, Navy Denim, Light Gray Dress Pants
      layerIds = ["cl_5b5z3gwzvd", "cl_1v25va0a1p", "cl_829jzbp6r6"]; // CK Striped Overshirt, Navy Shirt, Olive Cardigan
      shoeIds = ["cl_vkmns5xa72", "cl_8e6mr6gpp9"];
      beltId = "cl_ce13zskv3f";
      headwearId = "cl_kcee65pgzm";
    } else {
      topIds = ["cl_v4x8x91c03", "cl_61a4mn3vd7", "cl_vztmvdkvkt"]; // White Tee, Navy LS Polo, Cream Ringer
      bottomIds = ["cl_kk1bs1k133", "cl_yghwjdxb6y", "cl_pzqggw632h"]; // Navy Denim, Ivory Pleated, Charcoal Pleated
      layerIds = ["cl_kznfq4kdak", "cl_wr22sr96h5", "cl_5b5z3gwzvd"]; // Burgundy Sweater, Navy Shacket, CK Striped Overshirt
      shoeIds = [rainy ? "cl_95pz0s96rq" : "cl_vkmns5xa72", "cl_8e6mr6gpp9"];
      beltId = "cl_ce13zskv3f";
    }
  } else {
    paletteName = "Monochrome + Camel";
    paletteSummary = "Ultra-sleek black, charcoal & crisp white anchored by camel/brown — effortless city carry-on.";
    if (climate === "cold") {
      topIds = ["cl_v4x8x91c03", "cl_0e2f975as6", "cl_xxd4tzszea"]; // White Tee, Black Tee, Charcoal LS Tee
      bottomIds = ["cl_qafaq9j6p7", "cl_zex9cnqkwv", "cl_pzqggw632h"]; // Black Wide, Black Jeans, Charcoal Trousers
      layerIds = ["cl_p4yhsr7q2s", "cl_t73na4t6ns", "cl_wphqxp1f37"]; // Camel Overcoat, Black Leather Jacket, Black Sweater
      shoeIds = ["cl_95pz0s96rq", "cl_8e6mr6gpp9"];
      beltId = "cl_ce13zskv3f";
    } else if (climate === "warm") {
      topIds = ["cl_v4x8x91c03", "cl_0e2f975as6", "cl_9wgsays47j"]; // White Tee, Black Tee, Black Polo
      bottomIds = ["cl_0d9mzt5q8w", "cl_01hcpy706f", "cl_yt5dwswebg"]; // Black Loose Trousers, Light Gray Dress, Beige Jeans
      layerIds = ["cl_8m44azj9v6", "cl_5b5z3gwzvd", "cl_f48kxjm6jy"]; // Black Plaid Shirt, CK Striped Overshirt, Sage Overshirt
      shoeIds = ["cl_vkmns5xa72", "cl_8e6mr6gpp9"];
      beltId = "cl_ce13zskv3f";
    } else {
      topIds = ["cl_v4x8x91c03", "cl_0e2f975as6", "cl_apaahc1jcg"]; // White Tee, Black Tee, Black Henley
      bottomIds = ["cl_qafaq9j6p7", "cl_pzqggw632h", "cl_yt5dwswebg"]; // Black Wide, Charcoal Pleated, Beige Jeans
      layerIds = ["cl_t73na4t6ns", "cl_p4yhsr7q2s", "cl_8m44azj9v6"]; // Black Leather Jacket, Camel Coat, Black Plaid Shirt
      shoeIds = ["cl_95pz0s96rq", "cl_8e6mr6gpp9"];
      beltId = "cl_ce13zskv3f";
    }
  }

  const tops = resolveIds(topIds, "base");
  const bottoms = resolveIds(bottomIds, "bottom");
  const layers = resolveIds(layerIds, "outer");
  const shoeA = WARDROBE_BY_ID[shoeIds[0]] ?? WARDROBE.find((w) => w.role === "shoe")!;
  const shoeB = WARDROBE_BY_ID[shoeIds[1]] ?? WARDROBE.filter((w) => w.role === "shoe")[1]!;
  const belt = WARDROBE_BY_ID[beltId] ?? WARDROBE.find((w) => w.role === "belt")!;
  const headwear = headwearId ? WARDROBE_BY_ID[headwearId] ?? null : null;
  const scarf = scarfId ? WARDROBE_BY_ID[scarfId] ?? null : null;

  return {
    paletteName,
    paletteSummary,
    tops,
    bottoms,
    layers,
    shoes: [shoeA, shoeB],
    belt,
    headwear,
    scarf,
    underTee,
  };
}

/**
 * Converts a Sudoku selection (1 top + 1 bottom + 1 layer + active shoe) into OutfitSlots for the Mannequin.
 */
export function sudokuComboToOutfit(
  capsule: SudokuCapsule,
  topIdx: 0 | 1 | 2,
  bottomIdx: 0 | 1 | 2,
  layerIdx: 0 | 1 | 2,
  shoeIdx: 0 | 1,
  includeLayer = true
): OutfitSlots {
  const top = capsule.tops[topIdx];
  const bottom = capsule.bottoms[bottomIdx];
  const layer = includeLayer ? capsule.layers[layerIdx] : null;
  const shoe = capsule.shoes[shoeIdx];

  // Put outer-role pieces in `outer`, sweater/overshirt pieces in `mid`
  let base: WardrobeItem | null = null;
  let mid: WardrobeItem | null = null;
  let outer: WardrobeItem | null = null;

  if (top.role === "base") {
    base = top;
  } else {
    mid = top;
    base = top.category === "sweater" ? capsule.underTee : null;
  }

  if (layer) {
    if (layer.role === "outer") {
      outer = layer;
    } else if (!mid) {
      mid = layer;
      if (!base) base = capsule.underTee;
    } else {
      // Both top and layer are mid-role -> elevate layer to outer shell visually
      outer = layer;
    }
  }

  return {
    base,
    mid,
    outer,
    bottom,
    shoe,
    belt: capsule.belt,
    headwear: shoeIdx === 0 ? capsule.headwear : null,
    scarf: outer && capsule.scarf ? capsule.scarf : null,
  };
}

/**
 * Returns swap candidates for a Sudoku grid cell, sorted by mutual color harmony
 * against ALL OTHER items in the 3x3 capsule so the Sudoku invariant never breaks!
 */
export function getSudokuSwapCandidates(
  capsule: SudokuCapsule,
  kind: "top" | "bottom" | "layer",
  slotIndex: 0 | 1 | 2
): WardrobeItem[] {
  const alreadyInCapsule = new Set([
    ...capsule.tops.map((i) => i.id),
    ...capsule.bottoms.map((i) => i.id),
    ...capsule.layers.map((i) => i.id),
  ]);

  const otherGroups =
    kind === "top"
      ? [...capsule.bottoms, ...capsule.layers]
      : kind === "bottom"
        ? [...capsule.tops, ...capsule.layers]
        : [...capsule.tops, ...capsule.bottoms];

  const pool = WARDROBE.filter((w) => {
    if (alreadyInCapsule.has(w.id)) return false;
    if (kind === "top") return w.role === "base" || (w.role === "mid" && w.warmth <= 2);
    if (kind === "bottom") return w.role === "bottom";
    return w.role === "outer" || (w.role === "mid" && (w.category === "sweater" || w.openLayerFriendly));
  });

  return pool
    .map((item) => {
      let compat = 0;
      for (const other of otherGroups) {
        compat += colorsHarmonize(item.colorGroup, other.colorGroup)
          ? colorPairScore(item.colorGroup, other.colorGroup)
          : -6;
      }
      // Slight bonus for keeping neutral solid versatility (per @ajmaldanial's comment)
      if (item.pattern === "solid_color") compat += 3;
      return { item, score: compat + item.skinToneScore * 0.3 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 16)
    .map((x) => x.item);
}
