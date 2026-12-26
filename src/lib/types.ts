export type GarmentRole =
  | "base"
  | "mid"
  | "outer"
  | "bottom"
  | "shoe"
  | "headwear"
  | "belt"
  | "scarf"
  | "tie";

export type ColorGroup =
  | "black"
  | "charcoal"
  | "light_gray"
  | "white"
  | "cream_beige"
  | "brown"
  | "camel"
  | "olive"
  | "navy"
  | "cobalt_blue"
  | "burgundy"
  | "lavender"
  | "teal";

export type LengthProportion = "cropped" | "regular" | "long";

export type PantFoundation = "jeans" | "chino" | "pleated" | "textured";

export type Vibe = "smart_work" | "sf_casual" | "elevated_evening" | "cozy_layered";

export type TimeSlot = "morning" | "midday" | "evening";

export type ComfortBias = -1 | 0 | 1; // -1 = runs cold (+warmth), 0 = neutral, +1 = runs warm (-warmth)

export interface WardrobeItem {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  parentCategory: string;
  role: GarmentRole;
  secondaryRole?: GarmentRole; // e.g., an overshirt or knit polo that can be standalone OR mid-layer
  colors: string[];
  colorGroup: ColorGroup;
  pattern: string;
  material: string | null;
  sleeveLength: string | null;
  fit: string | null;
  proportion: LengthProportion;
  warmth: number; // 0 (sandals/linen) to 5 (heavy wool coat)
  formality: number; // 1 (sport/relaxed) to 5 (formal dress)
  rainFriendly: boolean;
  tuckable: boolean;
  canPeekUnder: boolean; // Crisp tees that peek cleanly under sweaters/overshirts
  openLayerFriendly: boolean; // Shirts/overshirts worn unbuttoned over a tee
  skinToneScore: number; // 1-10 flattering score for warm wheatish Indian skin tone
  dsArchetype?: string; // Signature Daniel Simmons / 2027 DS Styling tags
  pantFoundation?: PantFoundation; // @maddygstyle bottom-up foundation: jeans | chino | pleated | textured
  image: string;
  aspect: number; // width / height after alpha-trim
}

export interface OutfitSlots {
  base: WardrobeItem | null; // Peek tee / inner layer
  mid: WardrobeItem | null; // Sweater / shirt / polo / overshirt
  outer: WardrobeItem | null; // Jacket / shacket / coat / cardigan
  bottom: WardrobeItem;
  shoe: WardrobeItem;
  belt: WardrobeItem | null;
  headwear: WardrobeItem | null;
  scarf: WardrobeItem | null;
}

export interface StyledLook {
  id: string;
  title: string;
  formulaTag: string; // e.g. "1/3–2/3 Cropped Layer", "Column + Statement Coat", "Open Overshirt + Peek Tee"
  slots: OutfitSlots;
  stylistNote: string;
  layeringSteps: string[];
  score: number;
  tucked: boolean;
}

export interface WeatherSlotData {
  slot: TimeSlot;
  label: string;
  hourLabel: string;
  tempC: number;
  feelsLikeC: number;
  windMph: number;
  precipProb: number;
  weatherCode: number;
  condition: string;
  isWindy: boolean;
  isRainy: boolean;
}

export interface DayWeather {
  locationName: string;
  latitude: number;
  longitude: number;
  currentTempC: number;
  currentFeelsLikeC: number;
  currentWindMph: number;
  currentPrecipProb: number;
  currentCode: number;
  currentCondition: string;
  highC: number;
  lowC: number;
  uvMax: number;
  slots: Record<TimeSlot, WeatherSlotData>;
  fetchedAt: string;
}

export interface TripForecast {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  days: number;
  avgHighC: number;
  avgLowC: number;
  avgFeelsHighC: number;
  avgFeelsLowC: number;
  minFeelsLikeC: number;
  maxFeelsLikeC: number;
  rainDays: number;
  maxWindMph: number;
  climateTag: "cold" | "mild_layered" | "warm";
}

export interface SudokuCapsule {
  paletteName: string;
  paletteSummary: string;
  // 3x3 Sudoku core: 3 bases/tops, 3 bottoms, 3 layers (mid/outer) -> 27 core outfits
  tops: [WardrobeItem, WardrobeItem, WardrobeItem];
  bottoms: [WardrobeItem, WardrobeItem, WardrobeItem];
  layers: [WardrobeItem, WardrobeItem, WardrobeItem];
  // Minimal essentials outside the 9-piece clothing core
  shoes: [WardrobeItem, WardrobeItem];
  belt: WardrobeItem;
  headwear: WardrobeItem | null;
  scarf: WardrobeItem | null;
  underTee: WardrobeItem; // Crisp white/cream peek tee
}
