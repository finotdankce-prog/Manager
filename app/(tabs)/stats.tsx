import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Rect,
  Text as SvgText,
  Line,
  Defs,
  LinearGradient as SvgGradient,
  Stop,
} from "react-native-svg";
import { Ionicons } from "@expo/vector-icons";
import { useWater } from "@/context/WaterContext";
import Colors from "@/constants/colors";
import { totalIntake, formatDate } from "@/lib/storage";

const CHART_WIDTH = 320;
const CHART_HEIGHT = 160;
const BAR_PADDING = 6;

function WeeklyChart({
  weekData,
  goal,
}: {
  weekData: { date: string; entries: any[] }[];
  goal: number;
}) {
  const barCount = weekData.length;
  const barWidth = (CHART_WIDTH - BAR_PADDING * (barCount + 1)) / barCount;
  const maxVal = Math.max(goal * 1.2, ...weekData.map((d) => totalIntake(d.entries)));

  const labels = weekData.map((d) => {
    const parts = d.date.split("-");
    const date = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    return date.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2);
  });

  const goalY = CHART_HEIGHT - (goal / maxVal) * CHART_HEIGHT;

  return (
    <Svg width={CHART_WIDTH} height={CHART_HEIGHT + 24}>
      <Defs>
        <SvgGradient id="barGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={Colors.accent} stopOpacity="1" />
          <Stop offset="100%" stopColor={Colors.primary} stopOpacity="0.9" />
        </SvgGradient>
        <SvgGradient id="completedGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#00E5B0" stopOpacity="1" />
          <Stop offset="100%" stopColor={Colors.success} stopOpacity="0.9" />
        </SvgGradient>
      </Defs>

      {/* Goal line */}
      <Line
        x1={0}
        y1={goalY}
        x2={CHART_WIDTH}
        y2={goalY}
        stroke={Colors.warning}
        strokeWidth={1}
        strokeDasharray="4,4"
        opacity={0.6}
      />

      {weekData.map((day, i) => {
        const intake = totalIntake(day.entries);
        const barH = Math.max((intake / maxVal) * CHART_HEIGHT, 2);
        const x = BAR_PADDING + i * (barWidth + BAR_PADDING);
        const y = CHART_HEIGHT - barH;
        const isComplete = intake >= goal;

        return (
          <React.Fragment key={day.date}>
            <Rect
              x={x}
              y={CHART_HEIGHT}
              width={barWidth}
              height={2}
              rx={2}
              fill="rgba(255,255,255,0.06)"
            />
            <Rect
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              rx={6}
              fill={isComplete ? "url(#completedGradient)" : "url(#barGradient)"}
              opacity={intake === 0 ? 0.15 : 1}
            />
            <SvgText
              x={x + barWidth / 2}
              y={CHART_HEIGHT + 18}
              textAnchor="middle"
              fontSize={11}
              fill={Colors.textSecondary}
              fontWeight="500"
            >
              {labels[i]}
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

function StatCard({
  label,
  value,
  unit,
  icon,
  color,
}: {
  label: string;
  value: string;
  unit?: string;
  icon: string;
  color: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: color + "20" }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>
        {value}
        {unit && <Text style={styles.statUnit}> {unit}</Text>}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const { weekData, settings } = useWater();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  const stats = useMemo(() => {
    const totals = weekData.map((d) => totalIntake(d.entries));
    const nonZero = totals.filter((t) => t > 0);
    const avg = nonZero.length > 0 ? Math.round(nonZero.reduce((a, b) => a + b, 0) / nonZero.length) : 0;
    const best = totals.length > 0 ? Math.max(...totals) : 0;
    const streak = (() => {
      let s = 0;
      for (let i = totals.length - 1; i >= 0; i--) {
        if (totals[i] >= settings.dailyGoal) s++;
        else break;
      }
      return s;
    })();
    const goalsHit = totals.filter((t) => t >= settings.dailyGoal).length;
    const weekTotal = totals.reduce((a, b) => a + b, 0);
    return { avg, best, streak, goalsHit, weekTotal };
  }, [weekData, settings.dailyGoal]);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <LinearGradient
        colors={[Colors.navy, Colors.navyLight, Colors.navy]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.header}>
        <Text style={styles.title}>Weekly Stats</Text>
        <Text style={styles.subtitle}>Last 7 days</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: botPad + 100 }}
        contentInsetAdjustmentBehavior="automatic"
      >
        <View style={styles.chartCard}>
          <View style={styles.chartLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.legendText}>Intake</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.warning, opacity: 0.6 }]} />
              <Text style={styles.legendText}>Goal ({settings.dailyGoal} ml)</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
              <Text style={styles.legendText}>Goal met</Text>
            </View>
          </View>
          <View style={styles.chartWrapper}>
            <WeeklyChart weekData={weekData} goal={settings.dailyGoal} />
          </View>
        </View>

        <View style={styles.statsGrid}>
          <StatCard
            label="Daily Average"
            value={stats.avg.toLocaleString()}
            unit="ml"
            icon="water"
            color={Colors.primary}
          />
          <StatCard
            label="Best Day"
            value={stats.best.toLocaleString()}
            unit="ml"
            icon="trophy"
            color={Colors.warning}
          />
          <StatCard
            label="Goal Streak"
            value={String(stats.streak)}
            unit="days"
            icon="flame"
            color="#FF6B6B"
          />
          <StatCard
            label="Goals Hit"
            value={`${stats.goalsHit}/7`}
            icon="checkmark-circle"
            color={Colors.success}
          />
        </View>

        <View style={styles.weekTotalCard}>
          <View style={styles.weekTotalLeft}>
            <Text style={styles.weekTotalLabel}>This Week Total</Text>
            <Text style={styles.weekTotalValue}>
              {(stats.weekTotal / 1000).toFixed(1)}
              <Text style={styles.weekTotalUnit}> L</Text>
            </Text>
          </View>
          <View style={styles.weekTotalRight}>
            <Text style={styles.weekTotalGoalLabel}>Weekly goal</Text>
            <Text style={styles.weekTotalGoalValue}>
              {(settings.dailyGoal * 7 / 1000).toFixed(1)} L
            </Text>
            <View style={styles.weekProgressBg}>
              <View
                style={[
                  styles.weekProgressFill,
                  {
                    width: `${Math.min((stats.weekTotal / (settings.dailyGoal * 7)) * 100, 100)}%` as any,
                    backgroundColor:
                      stats.weekTotal >= settings.dailyGoal * 7
                        ? Colors.success
                        : Colors.primary,
                  },
                ]}
              />
            </View>
          </View>
        </View>
      </ScrollView>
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
  chartCard: {
    marginHorizontal: 24,
    backgroundColor: Colors.navyCard,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.08)",
    marginBottom: 16,
  },
  chartLegend: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 16,
    flexWrap: "wrap",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  chartWrapper: {
    alignItems: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 24,
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: "44%",
    backgroundColor: Colors.navyCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.08)",
    gap: 6,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  statUnit: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  weekTotalCard: {
    marginHorizontal: 24,
    backgroundColor: Colors.navyCard,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.08)",
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  weekTotalLeft: {
    flex: 1,
  },
  weekTotalLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  weekTotalValue: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -1,
  },
  weekTotalUnit: {
    fontSize: 20,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  weekTotalRight: {
    flex: 1,
    alignItems: "flex-end",
    gap: 6,
  },
  weekTotalGoalLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  weekTotalGoalValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  weekProgressBg: {
    width: "100%",
    height: 6,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 3,
    overflow: "hidden",
  },
  weekProgressFill: {
    height: "100%",
    borderRadius: 3,
  },
});
