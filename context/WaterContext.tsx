import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  ReactNode,
} from "react";
import {
  WaterEntry,
  WaterSettings,
  DayData,
  loadEntriesForDate,
  addEntry,
  removeEntry,
  loadSettings,
  saveSettings,
  loadWeekData,
  getTodayDate,
  totalIntake,
} from "@/lib/storage";

interface WaterContextValue {
  todayDate: string;
  todayEntries: WaterEntry[];
  todayTotal: number;
  settings: WaterSettings;
  weekData: DayData[];
  isLoading: boolean;
  addWater: (amount: number) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  updateSettings: (settings: WaterSettings) => Promise<void>;
  refreshWeekData: () => Promise<void>;
}

const WaterContext = createContext<WaterContextValue | null>(null);

export function WaterProvider({ children }: { children: ReactNode }) {
  const todayDate = getTodayDate();
  const [todayEntries, setTodayEntries] = useState<WaterEntry[]>([]);
  const [settings, setSettings] = useState<WaterSettings>({
    dailyGoal: 2500,
    presets: [150, 250, 350, 500],
  });
  const [weekData, setWeekData] = useState<DayData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const [entries, s, week] = await Promise.all([
        loadEntriesForDate(getTodayDate()),
        loadSettings(),
        loadWeekData(),
      ]);
      setTodayEntries(entries);
      setSettings(s);
      setWeekData(week);
      setIsLoading(false);
    }
    init();
  }, []);

  const addWater = useCallback(
    async (amount: number) => {
      const updated = await addEntry(todayDate, amount);
      setTodayEntries(updated);
      setWeekData((prev) =>
        prev.map((d) =>
          d.date === todayDate ? { ...d, entries: updated } : d
        )
      );
    },
    [todayDate]
  );

  const deleteEntry = useCallback(
    async (id: string) => {
      const updated = await removeEntry(todayDate, id);
      setTodayEntries(updated);
      setWeekData((prev) =>
        prev.map((d) =>
          d.date === todayDate ? { ...d, entries: updated } : d
        )
      );
    },
    [todayDate]
  );

  const updateSettings = useCallback(async (s: WaterSettings) => {
    await saveSettings(s);
    setSettings(s);
  }, []);

  const refreshWeekData = useCallback(async () => {
    const week = await loadWeekData();
    setWeekData(week);
  }, []);

  const todayTotal = useMemo(() => totalIntake(todayEntries), [todayEntries]);

  const value = useMemo(
    () => ({
      todayDate,
      todayEntries,
      todayTotal,
      settings,
      weekData,
      isLoading,
      addWater,
      deleteEntry,
      updateSettings,
      refreshWeekData,
    }),
    [
      todayDate,
      todayEntries,
      todayTotal,
      settings,
      weekData,
      isLoading,
      addWater,
      deleteEntry,
      updateSettings,
      refreshWeekData,
    ]
  );

  return (
    <WaterContext.Provider value={value}>{children}</WaterContext.Provider>
  );
}

export function useWater() {
  const ctx = useContext(WaterContext);
  if (!ctx) throw new Error("useWater must be used within WaterProvider");
  return ctx;
}
