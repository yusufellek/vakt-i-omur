import { Coordinates, CalculationMethod, PrayerTimes, Prayer } from 'adhan';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface City {
  name: string;
  lat: number;
  lon: number;
}

export const CITIES: City[] = [
  { name: 'İstanbul', lat: 41.0082, lon: 28.9784 },
  { name: 'Ankara', lat: 39.9208, lon: 32.8541 },
  { name: 'İzmir', lat: 38.4192, lon: 27.1287 },
  { name: 'Bursa', lat: 40.1826, lon: 29.0665 },
  { name: 'Antalya', lat: 36.8969, lon: 30.7133 },
  { name: 'Konya', lat: 37.8667, lon: 32.4833 },
  { name: 'Adana', lat: 37.0, lon: 35.3213 },
  { name: 'Gaziantep', lat: 37.0662, lon: 37.3833 },
  { name: 'Şanlıurfa', lat: 37.1591, lon: 38.7969 },
  { name: 'Kayseri', lat: 38.7312, lon: 35.4787 },
  { name: 'Mersin', lat: 36.8, lon: 34.6333 },
  { name: 'Trabzon', lat: 41.0027, lon: 39.7168 },
  { name: 'Diyarbakır', lat: 37.9144, lon: 40.2306 },
  { name: 'Erzurum', lat: 39.9086, lon: 41.2769 },
  { name: 'Samsun', lat: 41.2867, lon: 36.33 },
  { name: 'Van', lat: 38.4891, lon: 43.4089 },
];

const CITY_KEY = 'selectedCity';

export async function getSavedCity(): Promise<City | null> {
  const raw = await AsyncStorage.getItem(CITY_KEY);
  if (!raw) return null;
  return JSON.parse(raw) as City;
}

export async function saveCity(city: City): Promise<void> {
  await AsyncStorage.setItem(CITY_KEY, JSON.stringify(city));
}

export interface DailyPrayerTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export function calculatePrayerTimes(city: City, date: Date = new Date()): DailyPrayerTimes {
  const coords = new Coordinates(city.lat, city.lon);
  const params = CalculationMethod.Turkey();
  const times = new PrayerTimes(coords, date, params);
  return {
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  };
}

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export const PRAYER_ORDER: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function getNextPrayer(times: DailyPrayerTimes, now: Date = new Date()): PrayerName | null {
  for (const name of PRAYER_ORDER) {
    if (times[name] > now) return name;
  }
  return null;
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatCountdown(target: Date, now: Date = new Date()): string {
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) return '0 dk';
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
