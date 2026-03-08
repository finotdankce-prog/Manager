import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Platform,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useWater } from "@/context/WaterContext";
import Colors from "@/constants/colors";
import {
  WaterEntry,
  DayData,
  loadEntriesForDate,
  totalIntake,
  formatDate,
  formatTime,
  getTodayDate,
} from "@/lib/storage";

const HISTORY_DAYS = 30;

function buildHistoryDates(): string[] {
  const dates: string[] = [];
  const today = new Date();
  for (let i = 0; i < HISTORY_DAYS; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    );
  }
  return dates;
}

interface DaySectionProps {
  day: DayData;
  goal: number;
}

function DaySection({ day, goal }: DaySectionProps) {
  const total = totalIntake(day.entries);
  const pct = Math.min((total / goal) * 100, 100);
  const isComplete = total >= goal;

  if (day.entries.length === 0) return null;

  return (
    <View style={styles.daySection}>
      <View style={styles.dayHeader}>
        <View style={styles.dayHeaderLeft}>
          <Text style={styles.dayLabel}>{formatDate(day.date)}</Text>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${pct}%` as any,
                  backgroundColor: isComplete ? Colors.success : Colors.primary,
                },
              ]}
            />
          </View>
        </View>
        <View style={styles.dayHeaderRight}>
          <Text style={[styles.dayTotal, isComplete && { color: Colors.success }]}>
            {total} ml
          </Text>
          {isComplete && (
            <Ionicons name="checkmark-circle" size={14} color={Colors.success} style={{ marginTop: 2 }} />
          )}
        </View>
      </View>
      <View style={styles.entriesContainer}>
        {day.entries.map((entry) => (
          <View key={entry.id} style={styles.historyEntry}>
            <View style={styles.entryDot} />
            <Text style={styles.historyEntryAmount}>{entry.amount} ml</Text>
            <Text style={styles.historyEntryTime}>{formatTime(entry.timestamp)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { settings, todayEntries, todayDate } = useWater();
  const [historyData, setHistoryData] = useState<DayData[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  const loadHistory = useCallback(async () => {
    const dates = buildHistoryDates();
    const results = await Promise.all(
      dates.map(async (date) => {
        if (date === todayDate) {
          return { date, entries: todayEntries };
        }
        const entries = await loadEntriesForDate(date);
        return { date, entries };
      })
    );
    setHistoryData(results.filter((d) => d.entries.length > 0));
  }, [todayEntries, todayDate]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadHistory();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <LinearGradient
        colors={[Colors.navy, Colors.navyLight, Colors.navy]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>Your hydration journey</Text>
      </View>

      <FlatList
        data={historyData}
        keyExtractor={(item) => item.date}
        renderItem={({ item }) => (
          <DaySection day={item} goal={settings.dailyGoal} />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: botPad + 100 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="water-outline" size={48} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>No history yet</Text>
            <Text style={styles.emptySubtitle}>Start tracking your water intake today</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navy,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 24,
  },
  daySection: {
    marginBottom: 20,
    backgroundColor: Colors.navyCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.08)",
  },
  dayHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  dayHeaderLeft: {
    flex: 1,
    marginRight: 16,
  },
  dayHeaderRight: {
    alignItems: "flex-end",
  },
  dayLabel: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 2,
  },
  dayTotal: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
  entriesContainer: {
    gap: 8,
  },
  historyEntry: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  entryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    opacity: 0.6,
  },
  historyEntryAmount: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: Colors.textPrimary,
    flex: 1,
  },
  historyEntryTime: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
});
