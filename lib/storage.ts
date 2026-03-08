import AsyncStorage from "@react-native-async-storage/async-storage";

export interface WaterEntry {
  id: string;
  amount: number;
  timestamp: number;
}

export interface DayData {
  date: string;
  entries: WaterEntry[];
}

export interface WaterSettings {
  dailyGoal: number;
  presets: number[];
}

const DEFAULT_SETTINGS: WaterSettings = {
  dailyGoal: 2500,
  presets: [150, 250, 350, 500],
};

function getDateKey(date: string) {
  return `hydrate_entries_${date}`;
}

function getSettingsKey() {
  return "hydrate_settings";
}

export function getTodayDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (dateStr === getTodayDate()) return "Today";
  if (
    dateStr ===
    `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`
  )
    return "Yesterday";

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export async function loadEntriesForDate(date: string): Promise<WaterEntry[]> {
  try {
    const json = await AsyncStorage.getItem(getDateKey(date));
    if (!json) return [];
    return JSON.parse(json);
  } catch {
    return [];
  }
}

export async function saveEntriesForDate(
  date: string,
  entries: WaterEntry[]
): Promise<void> {
  await AsyncStorage.setItem(getDateKey(date), JSON.stringify(entries));
}

export async function addEntry(
  date: string,
  amount: number
): Promise<WaterEntry[]> {
  const entries = await loadEntriesForDate(date);
  const newEntry: WaterEntry = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    amount,
    timestamp: Date.now(),
  };
  const updated = [newEntry, ...entries];
  await saveEntriesForDate(date, updated);
  return updated;
}

export async function removeEntry(
  date: string,
  id: string
): Promise<WaterEntry[]> {
  const entries = await loadEntriesForDate(date);
  const updated = entries.filter((e) => e.id !== id);
  await saveEntriesForDate(date, updated);
  return updated;
}

export async function loadSettings(): Promise<WaterSettings> {
  try {
    const json = await AsyncStorage.getItem(getSettingsKey());
    if (!json) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(json) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: WaterSettings): Promise<void> {
  await AsyncStorage.setItem(getSettingsKey(), JSON.stringify(settings));
}

export async function loadWeekData(): Promise<DayData[]> {
  const result: DayData[] = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const entries = await loadEntriesForDate(dateStr);
    result.push({ date: dateStr, entries });
  }

  return result;
}

export function totalIntake(entries: WaterEntry[]): number {
  return entries.reduce((sum, e) => sum + e.amount, 0);
}
