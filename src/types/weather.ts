export interface WeatherHourlyItem {
  timeIso: string;
  hourLabelTa: string;
  hourLabelEn: string;
  isDaytime: boolean;
  conditionType: string;
  conditionTa: string;
  conditionEn: string;
  iconUri: string | null;
  temperatureC: number;
  rainChancePercent: number;
  windKmh: number;
}

export interface LiveWeatherPayload {
  source: 'google-weather';
  fetchedAtIso: string;
  observationTimeIso: string;
  timeZoneId: string;
  latitude: number;
  longitude: number;
  locationNameTa: string;
  locationNameEn: string;
  subLocalityTa: string;
  subLocalityEn: string;
  isDaytime: boolean;
  conditionType: string;
  conditionTa: string;
  conditionEn: string;
  iconUri: string | null;
  temperatureC: number;
  feelsLikeC: number;
  minTempC: number | null;
  maxTempC: number | null;
  humidityPercent: number;
  rainChancePercent: number;
  precipitationMm: number;
  thunderstormPercent: number;
  uvIndex: number | null;
  cloudCoverPercent: number;
  visibilityKm: number | null;
  pressureHpa: number | null;
  dewPointC: number | null;
  windSpeedKmh: number;
  windGustKmh: number | null;
  windDirectionDeg: number | null;
  windCardinalTa: string;
  windCardinalEn: string;
  hourly: WeatherHourlyItem[];
}
