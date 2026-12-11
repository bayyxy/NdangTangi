// src/types/briefing.ts
// Interface definitions  (Async & External API Call)

export interface WeatherCurrent {
  temperature: number;
  humidity: number;
  weatherCode: number;
  windSpeed: number;
  conditionLabel: string;
  campusAdvice: string;
}

export interface MorningQuote {
  id: number;
  quote: string;
  author: string;
}

export interface CampusTip {
  id: string;
  title: string;
  category: string;
  readTime: string;
  summary: string;
  content: string;
  actionItems: string[];
}

export interface LocationMeta {
  latitude: number;
  longitude: number;
  locationName: string;
  source: 'gps' | 'fallback';
  permissionDenied: boolean;
}

export interface BriefingData {
  weather: WeatherCurrent;
  quote: MorningQuote;
  tips: CampusTip[];
  location: LocationMeta;
  fetchedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
}
