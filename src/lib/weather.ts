import { DayWeather, TimeSlot, TripForecast, WeatherSlotData } from "./types";

export interface GeoLocationOption {
  name: string;
  admin?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export const SF_MICROCLIMATES: GeoLocationOption[] = [
  { name: "San Francisco", admin: "Downtown / SoMa", latitude: 37.7749, longitude: -122.4194 },
  { name: "Mission / Potrero", admin: "Warmer SF", latitude: 37.7599, longitude: -122.4148 },
  { name: "Sunset / Marina", admin: "Foggy & Breezy", latitude: 37.7604, longitude: -122.4956 },
];

export function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear";
  if (code <= 2) return "Partly Cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "SF Fog";
  if (code >= 51 && code <= 57) return "Light Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 95) return "Storms";
  return "Cloudy";
}

function buildSlot(
  slot: TimeSlot,
  label: string,
  hourLabel: string,
  tempC: number,
  feelsLikeC: number,
  windMph: number,
  precipProb: number,
  weatherCode: number
): WeatherSlotData {
  return {
    slot,
    label,
    hourLabel,
    tempC: Math.round(tempC),
    feelsLikeC: Math.round(feelsLikeC),
    windMph: Math.round(windMph),
    precipProb: Math.round(precipProb),
    weatherCode,
    condition: describeWeatherCode(weatherCode),
    isWindy: windMph >= 13,
    isRainy: precipProb >= 35 || (weatherCode >= 51 && weatherCode <= 82),
  };
}

export const FALLBACK_SF_WEATHER: DayWeather = {
  locationName: "San Francisco",
  latitude: 37.7749,
  longitude: -122.4194,
  currentTempC: 14,
  currentFeelsLikeC: 12,
  currentWindMph: 14,
  currentPrecipProb: 15,
  currentCode: 2,
  currentCondition: "Partly Cloudy",
  highC: 17,
  lowC: 9,
  uvMax: 4,
  slots: {
    morning: buildSlot("morning", "Morning", "8 AM", 10, 8, 11, 20, 45),
    midday: buildSlot("midday", "Midday", "1 PM", 17, 16, 14, 10, 1),
    evening: buildSlot("evening", "Evening", "7 PM", 12, 9, 16, 15, 2),
  },
  fetchedAt: new Date().toISOString(),
};

export async function fetchDayWeather(
  lat = 37.7749,
  lon = -122.4194,
  locationName = "San Francisco"
): Promise<DayWeather> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current:
      "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation_probability",
    hourly:
      "temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m",
    daily: "temperature_2m_max,temperature_2m_min,uv_index_max",
    temperature_unit: "celsius",
    wind_speed_unit: "mph",
    timezone: "auto",
    forecast_days: "2",
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) throw new Error("Weather fetch failed");
  const data = await res.json();

  const hourly = data.hourly;
  const pickHour = (targetHour: number) => {
    const idx = Math.min(targetHour, hourly.temperature_2m.length - 1);
    return {
      temp: hourly.temperature_2m[idx] ?? 14,
      feels: hourly.apparent_temperature[idx] ?? 12,
      wind: hourly.wind_speed_10m[idx] ?? 10,
      precip: hourly.precipitation_probability[idx] ?? 0,
      code: hourly.weather_code[idx] ?? 2,
    };
  };

  const m = pickHour(8);
  const d = pickHour(13);
  const e = pickHour(19);

  const curTemp = data.current?.temperature_2m ?? d.temp;
  const curFeels = data.current?.apparent_temperature ?? d.feels;
  const curWind = data.current?.wind_speed_10m ?? d.wind;
  const curPrecip = data.current?.precipitation_probability ?? d.precip;
  const curCode = data.current?.weather_code ?? d.code;

  return {
    locationName,
    latitude: lat,
    longitude: lon,
    currentTempC: Math.round(curTemp),
    currentFeelsLikeC: Math.round(curFeels),
    currentWindMph: Math.round(curWind),
    currentPrecipProb: Math.round(curPrecip),
    currentCode: curCode,
    currentCondition: describeWeatherCode(curCode),
    highC: Math.round(data.daily?.temperature_2m_max?.[0] ?? Math.max(m.temp, d.temp, e.temp)),
    lowC: Math.round(data.daily?.temperature_2m_min?.[0] ?? Math.min(m.temp, d.temp, e.temp)),
    uvMax: Math.round(data.daily?.uv_index_max?.[0] ?? 4),
    slots: {
      morning: buildSlot("morning", "Morning", "8 AM", m.temp, m.feels, m.wind, m.precip, m.code),
      midday: buildSlot("midday", "Midday", "1 PM", d.temp, d.feels, d.wind, d.precip, d.code),
      evening: buildSlot("evening", "Evening", "7 PM", e.temp, e.feels, e.wind, e.precip, e.code),
    },
    fetchedAt: new Date().toISOString(),
  };
}

export async function searchCities(query: string): Promise<GeoLocationOption[]> {
  if (!query.trim() || query.trim().length < 2) return [];
  const params = new URLSearchParams({
    name: query.trim(),
    count: "6",
    language: "en",
    format: "json",
  });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results ?? []).map(
    (r: {
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
    }) => ({
      name: r.name,
      admin: r.admin1,
      country: r.country,
      latitude: r.latitude,
      longitude: r.longitude,
    })
  );
}

export async function fetchTripForecast(
  city: GeoLocationOption,
  days = 5
): Promise<TripForecast> {
  const clampedDays = Math.max(2, Math.min(14, days));
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    daily:
      "temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,wind_speed_10m_max",
    temperature_unit: "celsius",
    wind_speed_unit: "mph",
    timezone: "auto",
    forecast_days: String(clampedDays),
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!res.ok) throw new Error("Trip forecast failed");
  const data = await res.json();
  const d = data.daily;

  const highs: number[] = d.temperature_2m_max ?? [18];
  const lows: number[] = d.temperature_2m_min ?? [10];
  const feelsHighs: number[] = d.apparent_temperature_max ?? highs;
  const feelsLows: number[] = d.apparent_temperature_min ?? lows;
  const precips: number[] = d.precipitation_probability_max ?? [10];
  const winds: number[] = d.wind_speed_10m_max ?? [10];

  const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length);
  const avgHighC = Math.round(avg(highs));
  const avgLowC = Math.round(avg(lows));
  const avgFeelsHighC = Math.round(avg(feelsHighs));
  const avgFeelsLowC = Math.round(avg(feelsLows));
  const minFeelsLikeC = Math.round(Math.min(...feelsLows));
  const maxFeelsLikeC = Math.round(Math.max(...feelsHighs));
  const rainDays = precips.filter((p) => p >= 40).length;
  const maxWindMph = Math.round(Math.max(...winds));

  // Decide travel layering climate strictly from Feels-Like °C
  const meanFeelsC = (avgFeelsHighC + avgFeelsLowC) / 2;
  const climateTag: TripForecast["climateTag"] =
    meanFeelsC <= 11 ? "cold" : meanFeelsC >= 22 ? "warm" : "mild_layered";

  return {
    city: city.name,
    country: city.country ?? city.admin ?? "",
    latitude: city.latitude,
    longitude: city.longitude,
    days: clampedDays,
    avgHighC,
    avgLowC,
    avgFeelsHighC,
    avgFeelsLowC,
    minFeelsLikeC,
    maxFeelsLikeC,
    rainDays,
    maxWindMph,
    climateTag,
  };
}

export function getDefaultTimeSlot(): TimeSlot {
  const h = new Date().getHours();
  if (h < 11) return "morning";
  if (h < 17) return "midday";
  return "evening";
}
