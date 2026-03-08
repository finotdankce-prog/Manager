import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useWater } from "@/context/WaterContext";
import Colors from "@/constants/colors";
import AsyncStorage from "@react-native-async-storage/async-storage";

const PRESET_OPTIONS = [100, 150, 200, 250, 300, 350, 400, 500, 600, 750, 1000];

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function SettingsRow({
  label,
  value,
  onPress,
  icon,
  iconColor,
  destructive,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  icon: string;
  iconColor?: string;
  destructive?: boolean;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.rowIcon, { backgroundColor: (iconColor || Colors.primary) + "20" }]}>
        <Ionicons name={icon as any} size={18} color={iconColor || Colors.primary} />
      </View>
      <Text style={[styles.rowLabel, destructive && { color: Colors.danger }]}>{label}</Text>
      <View style={styles.rowRight}>
        {value && <Text style={styles.rowValue}>{value}</Text>}
        <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
      </View>
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useWater();

  const [goalInput, setGoalInput] = useState(String(settings.dailyGoal));
  const [editingGoal, setEditingGoal] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  useEffect(() => {
    setGoalInput(String(settings.dailyGoal));
  }, [settings.dailyGoal]);

  const handleSaveGoal = async () => {
    const val = parseInt(goalInput, 10);
    if (!val || val < 500 || val > 10000) {
      Alert.alert("Invalid goal", "Please enter a value between 500 and 10000 ml.");
      setGoalInput(String(settings.dailyGoal));
      setEditingGoal(false);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await updateSettings({ ...settings, dailyGoal: val });
    setEditingGoal(false);
  };

  const togglePreset = async (amount: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newPresets = settings.presets.includes(amount)
      ? settings.presets.filter((p) => p !== amount)
      : [...settings.presets, amount].sort((a, b) => a - b).slice(0, 4);
    await updateSettings({ ...settings, presets: newPresets });
  };

  const handleClearToday = () => {
    Alert.alert(
      "Clear Today's Data",
      "This will remove all entries logged today. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            const todayKey = `hydrate_entries_${getTodayDateLocal()}`;
            await AsyncStorage.removeItem(todayKey);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      "Clear All Data",
      "This will permanently delete your entire hydration history. Are you sure?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Everything",
          style: "destructive",
          onPress: async () => {
            const keys = await AsyncStorage.getAllKeys();
            const hydrateKeys = keys.filter((k) => k.startsWith("hydrate_entries_"));
            await AsyncStorage.multiRemove(hydrateKeys);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            Alert.alert("Done", "All hydration data has been cleared.");
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <LinearGradient
        colors={[Colors.navy, Colors.navyLight, Colors.navy]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Customize your experience</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: botPad + 100 }}
      >
        <SectionHeader title="Daily Goal" />
        <View style={styles.card}>
          <View style={styles.goalRow}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.primary + "20" }]}>
              <Ionicons name="flag" size={18} color={Colors.primary} />
            </View>
            <Text style={styles.rowLabel}>Daily Target</Text>
            {editingGoal ? (
              <View style={styles.goalInputRow}>
                <TextInput
                  style={styles.goalInput}
                  value={goalInput}
                  onChangeText={setGoalInput}
                  keyboardType="numeric"
                  maxLength={5}
                  autoFocus
                  selectionColor={Colors.primary}
                  onSubmitEditing={handleSaveGoal}
                />
                <Text style={styles.goalUnit}>ml</Text>
                <TouchableOpacity onPress={handleSaveGoal} style={styles.saveBtn}>
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.goalValueRow}
                onPress={() => setEditingGoal(true)}
              >
                <Text style={styles.goalValue}>{settings.dailyGoal} ml</Text>
                <Ionicons name="pencil" size={14} color={Colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <SectionHeader title="Quick-Add Presets" />
        <View style={styles.card}>
          <Text style={styles.presetsHint}>Select up to 4 amounts for quick adding</Text>
          <View style={styles.presetsGrid}>
            {PRESET_OPTIONS.map((amt) => {
              const selected = settings.presets.includes(amt);
              return (
                <TouchableOpacity
                  key={amt}
                  style={[styles.presetChip, selected && styles.presetChipSelected]}
                  onPress={() => togglePreset(amt)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.presetChipText, selected && styles.presetChipTextSelected]}>
                    {amt} ml
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <SectionHeader title="Hydration Tips" />
        <View style={styles.card}>
          {[
            { icon: "sunny", color: "#FFB703", text: "Drink a glass of water when you wake up" },
            { icon: "restaurant", color: Colors.success, text: "Have a glass before each meal" },
            { icon: "fitness", color: Colors.primary, text: "Drink extra water during exercise" },
            { icon: "moon", color: "#A78BFA", text: "Limit drinking right before bed" },
          ].map((tip, i) => (
            <View key={i} style={[styles.tipRow, i < 3 && styles.tipBorder]}>
              <View style={[styles.tipIcon, { backgroundColor: tip.color + "20" }]}>
                <Ionicons name={tip.icon as any} size={16} color={tip.color} />
              </View>
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          ))}
        </View>

        <SectionHeader title="Data" />
        <View style={styles.card}>
          <TouchableOpacity style={styles.row} onPress={handleClearToday} activeOpacity={0.7}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.warning + "20" }]}>
              <Ionicons name="refresh" size={18} color={Colors.warning} />
            </View>
            <Text style={styles.rowLabel}>Clear Today's Data</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
          </TouchableOpacity>
          <View style={styles.rowDivider} />
          <TouchableOpacity style={styles.row} onPress={handleClearAll} activeOpacity={0.7}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.danger + "20" }]}>
              <Ionicons name="trash" size={18} color={Colors.danger} />
            </View>
            <Text style={[styles.rowLabel, { color: Colors.danger }]}>Clear All Data</Text>
            <Ionicons name="chevron-forward" size={16} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

function getTodayDateLocal(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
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
  sectionHeader: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 8,
  },
  card: {
    marginHorizontal: 24,
    backgroundColor: Colors.navyCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.08)",
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    marginLeft: 60,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: Colors.textPrimary,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowValue: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  goalInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  goalInput: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
    minWidth: 60,
    textAlign: "right",
    borderBottomWidth: 1,
    borderBottomColor: Colors.primary,
    paddingBottom: 2,
  },
  goalUnit: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  saveBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  goalValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  goalValue: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    color: Colors.primary,
  },
  presetsHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  presetsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    paddingBottom: 14,
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  presetChipSelected: {
    backgroundColor: Colors.primary + "25",
    borderColor: Colors.primary,
  },
  presetChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  presetChipTextSelected: {
    color: Colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  tipBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  tipIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textPrimary,
    lineHeight: 20,
  },
});
