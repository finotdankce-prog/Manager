import React, { useRef, useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  Platform,
  Pressable,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from "react-native-svg";
import { useWater } from "@/context/WaterContext";
import Colors from "@/constants/colors";
import { formatTime } from "@/lib/storage";

const RING_SIZE = 240;
const RING_STROKE = 18;
const RADIUS = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ProgressRing({ progress }: { progress: number }) {
  const clampedProgress = Math.min(progress, 1);
  const strokeDashoffset = CIRCUMFERENCE * (1 - clampedProgress);
  const isComplete = progress >= 1;

  return (
    <Svg width={RING_SIZE} height={RING_SIZE} style={{ transform: [{ rotate: "-90deg" }] }}>
      <Defs>
        <SvgGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={isComplete ? Colors.success : Colors.primary} />
          <Stop offset="100%" stopColor={isComplete ? "#00E5B0" : Colors.accent} />
        </SvgGradient>
      </Defs>
      <Circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RADIUS}
        stroke="rgba(255,255,255,0.06)"
        strokeWidth={RING_STROKE}
        fill="none"
      />
      <Circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RADIUS}
        stroke="url(#ringGradient)"
        strokeWidth={RING_STROKE}
        fill="none"
        strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function PresetButton({ amount, onPress }: { amount: number; onPress: () => void }) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.92, { damping: 15 }, () => {
      scale.value = withSpring(1, { damping: 12 });
    });
    onPress();
  };

  return (
    <Animated.View style={animatedStyle}>
      <TouchableOpacity style={styles.presetBtn} onPress={handlePress} activeOpacity={0.8}>
        <Ionicons name="water" size={16} color={Colors.primary} />
        <Text style={styles.presetBtnText}>{amount}ml</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

interface EntryItemProps {
  id: string;
  amount: number;
  timestamp: number;
  onDelete: (id: string) => void;
}

function EntryItem({ id, amount, timestamp, onDelete }: EntryItemProps) {
  return (
    <View style={styles.entryItem}>
      <View style={styles.entryLeft}>
        <View style={styles.entryDot} />
        <View>
          <Text style={styles.entryAmount}>{amount} ml</Text>
          <Text style={styles.entryTime}>{formatTime(timestamp)}</Text>
        </View>
      </View>
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onDelete(id);
        }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="trash-outline" size={16} color={Colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { todayEntries, todayTotal, settings, addWater, deleteEntry } = useWater();
  const [modalVisible, setModalVisible] = useState(false);
  const [customAmount, setCustomAmount] = useState("");

  const progress = todayTotal / settings.dailyGoal;
  const remaining = Math.max(settings.dailyGoal - todayTotal, 0);
  const isComplete = todayTotal >= settings.dailyGoal;

  const handleAddPreset = useCallback(
    async (amount: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await addWater(amount);
    },
    [addWater]
  );

  const handleAddCustom = useCallback(async () => {
    const val = parseInt(customAmount, 10);
    if (!val || val <= 0 || val > 5000) {
      Alert.alert("Invalid amount", "Please enter a value between 1 and 5000 ml.");
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await addWater(val);
    setCustomAmount("");
    setModalVisible(false);
  }, [customAmount, addWater]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <LinearGradient
        colors={[Colors.navy, Colors.navyLight, Colors.navy]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.header}>
        <Text style={styles.greeting}>Hydrate</Text>
        <Text style={styles.dateLabel}>
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </Text>
      </View>

      <View style={styles.ringContainer}>
        <ProgressRing progress={progress} />
        <View style={styles.ringCenter}>
          <Text style={styles.totalText}>{todayTotal}</Text>
          <Text style={styles.totalUnit}>ml</Text>
          <Text style={styles.goalText}>of {settings.dailyGoal} ml</Text>
          {isComplete ? (
            <View style={styles.completeBadge}>
              <Ionicons name="checkmark" size={12} color="#fff" />
              <Text style={styles.completeBadgeText}>Done!</Text>
            </View>
          ) : (
            <Text style={styles.remainingText}>{remaining} ml left</Text>
          )}
        </View>
      </View>

      <View style={styles.presetsRow}>
        {settings.presets.map((amt) => (
          <PresetButton key={amt} amount={amt} onPress={() => handleAddPreset(amt)} />
        ))}
        <TouchableOpacity
          style={styles.customBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="add" size={20} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.logSection}>
        <Text style={styles.logTitle}>Today's log</Text>
        {todayEntries.length === 0 ? (
          <View style={styles.emptyLog}>
            <Ionicons name="water-outline" size={32} color={Colors.textSecondary} />
            <Text style={styles.emptyLogText}>No entries yet. Start hydrating!</Text>
          </View>
        ) : (
          <FlatList
            data={todayEntries}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <EntryItem
                id={item.id}
                amount={item.amount}
                timestamp={item.timestamp}
                onDelete={deleteEntry}
              />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: botPad + 100 }}
            scrollEnabled={!!todayEntries.length}
          />
        )}
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Custom Amount</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={customAmount}
                onChangeText={setCustomAmount}
                placeholder="Enter ml"
                placeholderTextColor={Colors.textSecondary}
                keyboardType="numeric"
                maxLength={4}
                autoFocus
                selectionColor={Colors.primary}
              />
              <Text style={styles.inputUnit}>ml</Text>
            </View>
            <TouchableOpacity
              style={[styles.addBtn, !customAmount && styles.addBtnDisabled]}
              onPress={handleAddCustom}
              activeOpacity={0.8}
              disabled={!customAmount}
            >
              <Text style={styles.addBtnText}>Add Water</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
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
    paddingBottom: 8,
  },
  greeting: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  dateLabel: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 2,
  },
  ringContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    position: "relative",
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  totalText: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    letterSpacing: -2,
    lineHeight: 52,
  },
  totalUnit: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
    marginTop: -4,
  },
  goalText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 2,
  },
  completeBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.success,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
    marginTop: 6,
  },
  completeBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  remainingText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.accent,
    marginTop: 6,
    opacity: 0.8,
  },
  presetsRow: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 8,
    marginTop: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  presetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.navyCard,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.2)",
  },
  presetBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  customBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.navyCard,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.2)",
  },
  logSection: {
    flex: 1,
    paddingHorizontal: 24,
    marginTop: 20,
  },
  logTitle: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textSecondary,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  emptyLog: {
    alignItems: "center",
    paddingTop: 32,
    gap: 8,
  },
  emptyLogText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
  },
  entryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  entryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  entryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  entryAmount: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: Colors.textPrimary,
  },
  entryTime: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: Colors.textSecondary,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: Colors.navyCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingTop: 16,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignSelf: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.navyLight,
    borderRadius: 14,
    paddingHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(0,180,216,0.2)",
  },
  input: {
    flex: 1,
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: Colors.textPrimary,
    paddingVertical: 16,
  },
  inputUnit: {
    fontSize: 18,
    fontFamily: "Inter_500Medium",
    color: Colors.textSecondary,
  },
  addBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
  },
  addBtnDisabled: {
    opacity: 0.4,
  },
  addBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: "#fff",
    letterSpacing: 0.2,
  },
});
