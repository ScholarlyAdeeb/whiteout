export type AppPage = 'landing' | 'planner' | 'comparison' | 'research';
export type ThemePreference = 'light' | 'dark' | 'system';
export type WeatherLayer = 'Visibility' | 'PM2.5' | 'PM10' | 'Humidity' | 'Fog risk';
export type RouteId = 'nh152d' | 'nh44' | 'yamunanagar';
export type JourneyPreference = 'fastest' | 'lowest-fog' | 'balanced';

export const HERO_IMAGES = {
  dayLandscape:
    'https://lh3.googleusercontent.com/aida/ALJJyrASgCTX9SHSMkeOUW9_TbLZQfoBvyw9pzjR45ACKBWZc1FEC97_xRqRRud6Dv9lZsaPbLiPgnT2WQnA9UsgPyuThbUhYZh7CzQ0ksljIXxZP_BoXNM7umKOUQsZfAd-Xw5wf1Lm796r6QSktttgni5MdcuIX3QQsu9CTM6q644NtwS5KymAYb5YTF6j75iAj-1tJDF_wtdPi40LdKNQKmSh8fqL9IscGRJ9YfNGJg-hghYouZWxNaGy6C2LGPz5',
  dayPortrait:
    'https://lh3.googleusercontent.com/aida/ALJJyrCxPqsnibNRTzmd7fKlfvUqGP0HmBp9glXtK3_fPEXUxZpZ5QNI_nlP65V_ygP1hEtFpQel0F5UDKUnOiuzpZfQ3mFMTDjIfZOh1NKDu17UPHm5zWFjrpXlAsxsG3GZqlSz5xJOCkdsJGx7zXqNvin0X5wFaWIWVFu0NxXuxGiHCkNZCoTqR9t0tN5EQCLB0wqOXlUMvn7pDw9HsYN0cJbHJTsGc5FSj1OnU9wsWZs2EdDrbKdMSwi6bXDI0jyg14jG595Ffw0Z',
  nightLandscape:
    'https://lh3.googleusercontent.com/aida/ALJJyrAVBUTTL5ZnKhqUB2xClxZ2pB_iicKdoSk-MCj29BkKwzRUB3kSk0pE_ApWrG3t2RNazs3V4MfdplCyhkxn4Jd28zAYw6S9dVkU4jI01va1B93MsNiNodZ0y6W8dVEpCZ7757YiRDd6QK2yNXlJFb7yKyKRjqF3QhICffzREtEa9z8ELL7ltbQ3M65zm2bqMkwm-WuAh42qTWI07ywmJrQNtXwzeoiWANFolD9-kFYqR_X5BeQ4cK34Y0UWw9xsRj6ihpM5',
  nightPortrait:
    'https://lh3.googleusercontent.com/aida/ALJJyrCPdS9JUK1HmVgkLqlEePdxhl_9K2yHwIuZ11o8g9m90z8uafMv-zQrM3yvzdJQJ2FyFzDsb8A6qqXMYATYXOgayxoxccdHADQVxSRxykTPeWrLESbVpVoz7ge6Kg465t5iEfaLLCtOsBZPtlexsge01wV80j_kCPlLkhkA7qLx9TxA28bwxLscHgEWH6Ar3_Y4qHjGZDW0mEiK3LFFbTTt4D4PN7y-lBVQvmTEUTrRSp32C9RwRmUcXgZ9MDg_yEx1jR6Xva514eaTivgLhA',
};

export interface PlannerStepData {
  step: number;
  time: string;
  eta: string;
  karnalArr: string;
  minVis: number;
  below200: number;
  fogOpacity: number;
  pm25: number;
  pm10: number;
  humidity: number;
  fogRiskPct: number;
  barLevel: number; // 1..9
}

// 17 steps: 04:00 to 08:00 IST in 15-min intervals
export const PLANNER_STEPS: PlannerStepData[] = [
  { step: 0, time: '04:00', eta: '08:20 AM', karnalArr: '05:14 AM', minVis: 110, below200: 58, fogOpacity: 0.94, pm25: 224, pm10: 368, humidity: 98, fogRiskPct: 96, barLevel: 9 },
  { step: 1, time: '04:15', eta: '08:31 AM', karnalArr: '05:28 AM', minVis: 145, below200: 50, fogOpacity: 0.90, pm25: 205, pm10: 342, humidity: 97, fogRiskPct: 94, barLevel: 9 },
  { step: 2, time: '04:30', eta: '08:42 AM', karnalArr: '05:42 AM', minVis: 180, below200: 42, fogOpacity: 0.85, pm25: 186, pm10: 318, humidity: 96, fogRiskPct: 91, barLevel: 8 },
  { step: 3, time: '04:45', eta: '08:54 AM', karnalArr: '05:56 AM', minVis: 210, below200: 34, fogOpacity: 0.80, pm25: 179, pm10: 304, humidity: 95, fogRiskPct: 86, barLevel: 8 },
  { step: 4, time: '05:00', eta: '09:05 AM', karnalArr: '06:10 AM', minVis: 240, below200: 28, fogOpacity: 0.74, pm25: 172, pm10: 292, humidity: 94, fogRiskPct: 81, barLevel: 7 },
  { step: 5, time: '05:15', eta: '09:18 AM', karnalArr: '06:24 AM', minVis: 290, below200: 21, fogOpacity: 0.68, pm25: 164, pm10: 278, humidity: 93, fogRiskPct: 75, barLevel: 7 },
  { step: 6, time: '05:30', eta: '09:30 AM', karnalArr: '06:38 AM', minVis: 340, below200: 14, fogOpacity: 0.62, pm25: 158, pm10: 264, humidity: 91, fogRiskPct: 68, barLevel: 6 },
  { step: 7, time: '05:45', eta: '09:42 AM', karnalArr: '06:52 AM', minVis: 410, below200: 8, fogOpacity: 0.56, pm25: 152, pm10: 252, humidity: 89, fogRiskPct: 61, barLevel: 6 },
  { step: 8, time: '06:00', eta: '09:54 AM', karnalArr: '07:05 AM', minVis: 520, below200: 0, fogOpacity: 0.48, pm25: 146, pm10: 241, humidity: 87, fogRiskPct: 52, barLevel: 5 },
  { step: 9, time: '06:15', eta: '10:06 AM', karnalArr: '07:19 AM', minVis: 680, below200: 0, fogOpacity: 0.40, pm25: 138, pm10: 229, humidity: 84, fogRiskPct: 44, barLevel: 4 },
  { step: 10, time: '06:30', eta: '10:18 AM', karnalArr: '07:32 AM', minVis: 890, below200: 0, fogOpacity: 0.34, pm25: 131, pm10: 215, humidity: 81, fogRiskPct: 36, barLevel: 4 },
  { step: 11, time: '06:45', eta: '10:30 AM', karnalArr: '07:46 AM', minVis: 1120, below200: 0, fogOpacity: 0.28, pm25: 124, pm10: 204, humidity: 78, fogRiskPct: 28, barLevel: 3 },
  { step: 12, time: '07:00', eta: '10:42 AM', karnalArr: '08:00 AM', minVis: 1450, below200: 0, fogOpacity: 0.22, pm25: 118, pm10: 192, humidity: 74, fogRiskPct: 21, barLevel: 2 },
  { step: 13, time: '07:15', eta: '10:54 AM', karnalArr: '08:12 AM', minVis: 1850, below200: 0, fogOpacity: 0.16, pm25: 112, pm10: 181, humidity: 70, fogRiskPct: 14, barLevel: 2 },
  { step: 14, time: '07:30', eta: '11:06 AM', karnalArr: '08:26 AM', minVis: 2400, below200: 0, fogOpacity: 0.12, pm25: 104, pm10: 170, humidity: 66, fogRiskPct: 10, barLevel: 1 },
  { step: 15, time: '07:45', eta: '11:18 AM', karnalArr: '08:40 AM', minVis: 3100, below200: 0, fogOpacity: 0.08, pm25: 98, pm10: 158, humidity: 62, fogRiskPct: 7, barLevel: 1 },
  { step: 16, time: '08:00', eta: '11:30 AM', karnalArr: '08:54 AM', minVis: 3800, below200: 0, fogOpacity: 0.05, pm25: 92, pm10: 148, humidity: 58, fogRiskPct: 5, barLevel: 1 },
];

export interface CorridorNode {
  id: string;
  name: string;
  region: string;
  km: number;
  x: number;
  y: number;
  offsetMin: number;
  visMultiplier: number;
  humidityDelta: number;
  pm25Delta: number;
  conditionLabel: string;
}

export const NH44_NODES: CorridorNode[] = [
  { id: 'delhi', name: 'New Delhi', region: 'NCT Delhi', km: 0, x: 605, y: 595, offsetMin: 0, visMultiplier: 3.1, humidityDelta: -8, pm25Delta: 22, conditionLabel: 'Urban haze' },
  { id: 'sonipat', name: 'Sonipat', region: 'Haryana', km: 44, x: 580, y: 492, offsetMin: 28, visMultiplier: 2.2, humidityDelta: -3, pm25Delta: 8, conditionLabel: 'Mist' },
  { id: 'panipat', name: 'Panipat', region: 'Haryana', km: 88, x: 548, y: 424, offsetMin: 52, visMultiplier: 0.92, humidityDelta: 1, pm25Delta: 12, conditionLabel: 'Dense fog' },
  { id: 'karnal', name: 'Karnal', region: 'Haryana', km: 125, x: 542, y: 350, offsetMin: 72, visMultiplier: 1.0, humidityDelta: 0, pm25Delta: 0, conditionLabel: 'Critical sector' },
  { id: 'kurukshetra', name: 'Kurukshetra', region: 'Haryana', km: 162, x: 512, y: 284, offsetMin: 98, visMultiplier: 1.35, humidityDelta: -2, pm25Delta: -18, conditionLabel: 'Unobserved gap' },
  { id: 'ambala', name: 'Ambala', region: 'Haryana', km: 202, x: 465, y: 190, offsetMin: 128, visMultiplier: 1.85, humidityDelta: -5, pm25Delta: -34, conditionLabel: 'Lifting mist' },
  { id: 'chandigarh', name: 'Chandigarh', region: 'UT', km: 248, x: 492, y: 92, offsetMin: 168, visMultiplier: 4.1, humidityDelta: -12, pm25Delta: -68, conditionLabel: 'Clear corridor' },
];

export interface CorridorRouteOption {
  id: RouteId;
  code: string;
  label: string;
  shortLabel: string;
  preferenceTag: string;
  preference: JourneyPreference;
  distanceKm: number;
  durationStr: string;
  durationDeltaMin: number;
  baseArrival: string;
  minVis: number;
  below200Km: number;
  below1kmKm: number;
  pm25: number;
  coveragePct: number;
  recHeadlineLine1: string;
  recHeadlineLine2: string;
  recSubcopy: string;
}

export const ROUTE_OPTIONS: CorridorRouteOption[] = [
  {
    id: 'nh152d',
    code: 'NH-152D',
    label: 'NH-152D · Trans-Haryana',
    shortLabel: 'NH-152D · Balanced',
    preferenceTag: 'Balanced',
    preference: 'balanced',
    distanceKm: 274,
    durationStr: '4h 12m',
    durationDeltaMin: 14,
    baseArrival: '09:57',
    minVis: 410,
    below200Km: 11,
    below1kmKm: 64,
    pm25: 142,
    coveragePct: 96,
    recHeadlineLine1: '14 minutes longer.',
    recHeadlineLine2: '31 km less dense fog.',
    recSubcopy:
      'Leaving at 05:45 reduces predicted exposure to low-visibility road segments. Forecast is illustrative; no safety guarantee is implied.',
  },
  {
    id: 'nh44',
    code: 'NH-44',
    label: 'NH-44 · Direct Expressway',
    shortLabel: 'NH-44 · Fastest',
    preferenceTag: 'Fastest',
    preference: 'fastest',
    distanceKm: 248,
    durationStr: '3h 58m',
    durationDeltaMin: 0,
    baseArrival: '09:43',
    minVis: 140,
    below200Km: 42,
    below1kmKm: 118,
    pm25: 198,
    coveragePct: 88,
    recHeadlineLine1: 'Fastest arrival.',
    recHeadlineLine2: '42 km below 200 m.',
    recSubcopy:
      'Direct expressway saves 14 minutes but crosses dense radiation fog between Panipat and Karnal. Forecast is illustrative.',
  },
  {
    id: 'yamunanagar',
    code: 'NH-344',
    label: 'NH-344 · Via Yamunanagar',
    shortLabel: 'NH-344 · Lowest fog',
    preferenceTag: 'Lowest fog',
    preference: 'lowest-fog',
    distanceKm: 261,
    durationStr: '4h 26m',
    durationDeltaMin: 28,
    baseArrival: '10:11',
    minVis: 520,
    below200Km: 4,
    below1kmKm: 38,
    pm25: 118,
    coveragePct: 91,
    recHeadlineLine1: '28 minutes longer.',
    recHeadlineLine2: 'Lowest fog exposure.',
    recSubcopy:
      'Eastern foothill corridor avoids the central basin fog plume with only 4 km below 200 m. Forecast is illustrative.',
  },
];

export const LANDING_ROUTE_WAYPOINTS: [number, number][] = [
  [538, 450],
  [526, 414],
  [516, 378],
  [502, 332],
  [486, 298],
  [476, 266],
  [452, 224],
  [412, 178],
  [424, 142],
  [432, 104],
];

export interface ReplayHourPoint {
  time: string;
  pred: string;
  predMeters: number;
  obs: string;
  obsMeters: number;
  diff: string;
  cond: string;
}

export const PALAM_REPLAY_DATA: ReplayHourPoint[] = [
  { time: '04:00 IST', pred: '24,140 m', predMeters: 24140, obs: '0 m', obsMeters: 0, diff: '-24,140 m (-100.0%)', cond: 'Airport visibility observation' },
  { time: '05:00 IST', pred: '24,140 m', predMeters: 24140, obs: '0 m', obsMeters: 0, diff: '-24,140 m (-100.0%)', cond: 'Airport visibility observation' },
  { time: '06:00 IST', pred: '24,140 m', predMeters: 24140, obs: '0 m', obsMeters: 0, diff: '-24,140 m (-100.0%)', cond: 'Airport visibility observation' },
  { time: '07:00 IST', pred: '24,140 m', predMeters: 24140, obs: '0 m', obsMeters: 0, diff: '-24,140 m (-100.0%)', cond: 'Airport visibility observation' },
  { time: '08:00 IST', pred: '24,140 m', predMeters: 24140, obs: '0 m', obsMeters: 0, diff: '-24,140 m (-100.0%)', cond: 'Airport visibility observation' },
  { time: '09:00 IST', pred: '24,140 m', predMeters: 24140, obs: '50 m', obsMeters: 50, diff: '-24,090 m (-99.8%)', cond: 'Airport visibility observation' },
];

export interface ValidationStation {
  code: string;
  city: string;
  x: number;
  y: number;
  samples: number;
  denseFogEvents: number;
  recallLift: string;
  note: string;
}

export const VALIDATION_STATIONS: ValidationStation[] = [
  {
    code: 'DEL',
    city: 'Delhi (Palam)',
    x: 295,
    y: 165,
    samples: 1842,
    denseFogEvents: 214,
    recallLift: '+39.4%',
    note: 'Primary benchmark corridor origin; shallow inversion onset captured via dew-point depression.',
  },
  {
    code: 'ATQ',
    city: 'Amritsar',
    x: 155,
    y: 78,
    samples: 1524,
    denseFogEvents: 188,
    recallLift: '+36.8%',
    note: 'High nocturnal humidity near Sutlej agricultural belt.',
  },
  {
    code: 'JAI',
    city: 'Jaipur',
    x: 235,
    y: 255,
    samples: 1210,
    denseFogEvents: 64,
    recallLift: '+28.2%',
    note: 'Semi-arid southern boundary control station for false-alarm calibration.',
  },
  {
    code: 'LKO',
    city: 'Lucknow',
    x: 545,
    y: 235,
    samples: 1440,
    denseFogEvents: 169,
    recallLift: '+41.1%',
    note: 'Central Gangetic plain winter fog persistence station.',
  },
];

export const MODEL_INPUT_FEATURES = [
  'Temperature',
  'Relative humidity',
  'Dew point',
  'Dew-point depression',
  'Wind speed',
  'Atmospheric pressure',
  'Cloud cover',
  'Raw visibility forecast',
  'Hour of day',
];

export const MODEL_LIMITATIONS = [
  'Experimental machine learning model.',
  'Historical stitched weather forecasts.',
  'Airport observations as reference measurements.',
  'Limited geographical coverage.',
  'Prior-day tests cover airports. Live forecast lead times vary.',
  'Airport visibility may differ from road conditions.',
  'Forecasts cannot guarantee safe driving conditions.',
];

export const DATA_SOURCES = [
  'Open-Meteo',
  'Iowa Environmental Mesonet',
  'India Meteorological Department',
  'OpenStreetMap',
];

export const NORTHERN_CORRIDOR_CITIES = [
  'New Delhi',
  'Chandigarh',
  'Panipat',
  'Karnal',
  'Ambala',
  'Amritsar',
  'Jaipur',
  'Agra',
  'Lucknow',
];

export function formatMinutesAsClock(totalMinutes: number): string {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  const hrs24 = Math.floor(norm / 60);
  const mins = norm % 60;
  const suffix = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return `${String(hrs12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function formatStepTime24(step: number): string {
  const totalMinutes = 4 * 60 + step * 15;
  const hrs = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mins = String(totalMinutes % 60).padStart(2, '0');
  return `${hrs}:${mins}`;
}
