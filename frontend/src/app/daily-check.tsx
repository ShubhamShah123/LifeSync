import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import Toast from "react-native-toast-message";

import { upload_daily_check_url, get_daily_check_in_url } from "@/assets/constants/urls";
// const upload_daily_check_url = "https://your-api.example.com/daily-check";

// -----------------------------------------------------------------------
// Daily Check — same design system as the workout session screen,
// with an amber accent so it reads as its own screen.
// -----------------------------------------------------------------------

const accent = "#FBBF24"; // amber — page accent + weight
const accentTint = "rgba(251,191,36,0.12)";
const takenColor = "#34D399"; // green
const takenTint = "rgba(52,211,153,0.12)";
const missedColor = "#F87171"; // red
const missedTint = "rgba(248,113,113,0.12)";

type Status = "taken" | "missed" | null;

type Item = {
  key: string;
  label: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const MEALS: Item[] = [
  {
    key: "breakfast",
    label: "Breakfast",
    hint: "Morning",
    icon: "sunny-outline",
  },
  { key: "lunch", label: "Lunch", hint: "Midday", icon: "restaurant-outline" },
  {
    key: "snack",
    label: "Snack",
    hint: "Afternoon",
    icon: "nutrition-outline",
  },
  {
    key: "preWorkout",
    label: "Pre-workout",
    hint: "Before training",
    icon: "flash-outline",
  },
  { key: "dinner", label: "Dinner", hint: "Evening", icon: "moon-outline" },
];

const WORKOUT: Item = {
  key: "workout",
  label: "Workout",
  hint: "Today's session",
  icon: "barbell-outline",
};

export default function DailyCheck() {
  // ----------------------- USE STATES ---------------------------------
  const [statusMap, setStatusMap] = useState<Record<string, Status>>({});
  const [weight, setWeight] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [currDate, setCurrDate] = useState("");

  const goBack = () => router.back();
  const getToday = () =>
    new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });

  // ----------------------- USE EFFECTS --------------------------------
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
  const today = getToday();
  setCurrDate(today);

  const loadDailyCheck = async () => {
    try {
      const url = `${get_daily_check_in_url}query_date=${encodeURIComponent(today)}`;
      // console.log(url);

      const request = await fetch(url);
      const resp = await request.json();

      const saved = resp?.data?.[0]?.sVal;
      if (!saved) return; // nothing saved for today yet

      // "taken" / "missed" are kept, "" (or anything else) becomes null = not logged
      const toStatus = (v: unknown): Status =>
        v === "taken" || v === "missed" ? v : null;

      setStatusMap(
        Object.fromEntries(
          [...MEALS, WORKOUT].map((i) => [i.key, toStatus(saved[i.key])]),
        ),
      );
      setWeight(saved.weight ? String(saved.weight) : "");
    } catch (error) {
      console.log("ERROR LOADING DAILY CHECK:", error);
      Toast.show({ type: "error", text1: "Failed loading daily check!" });
    }
  };

  loadDailyCheck();
}, []);

  // ------------------------ HELPERS -------------------------------------
  const allItems = useMemo(() => [...MEALS, WORKOUT], []);
  const answeredCount = allItems.filter((i) => statusMap[i.key]).length;
  const takenCount = allItems.filter(
    (i) => statusMap[i.key] === "taken",
  ).length;
  const totalCount = allItems.length;
  const progress = answeredCount / totalCount;

  const weightValue = parseFloat(weight);
  const weightValid = !isNaN(weightValue) && weightValue > 0;

  // Enabled as soon as at least one item is logged (or a weight is entered)
  const canSave = (answeredCount > 0 || weightValid) && !isSaving;

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  const setStatus = (key: string, value: Exclude<Status, null>) => {
    setStatusMap((prev) => ({ ...prev, [key]: value }));
  };

  // Weight: digits plus a single decimal point, max 1 decimal place
  const onWeightChange = (text: string) => {
    let cleaned = text.replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    if (parts.length > 2) cleaned = parts[0] + "." + parts.slice(1).join("");
    const [whole, decimal] = cleaned.split(".");
    cleaned =
      decimal !== undefined
        ? `${whole.slice(0, 3)}.${decimal.slice(0, 1)}`
        : whole.slice(0, 3);
    setWeight(cleaned);
  };

  const handleSave = async () => {
    if (!canSave) return;
    setIsSaving(true);

    // Computed at save time so it's always today's date
    // const currentDate = new Date().toLocaleDateString("en-US", {
    //   month: "short", // "Nov"
    //   day: "2-digit", // "16"
    //   year: "numeric", // "2026"
    // });

    // Unanswered items are sent as null instead of being recorded as "missed"
    const to_send_data = {
      date: currDate,
      ...Object.fromEntries(
        allItems.map((i) => [i.key, statusMap[i.key] ?? ""]),
      ),
      weight: weightValid ? weightValue : "",
      hip: "",
      sessionId: "",
      stomach: "",
      thigh: "",
      waist: "",
    };

    setIsSaving(false);
    // console.log(to_send_data);
    Toast.show({ type: "success", text1: "Daily check still working!" });
    try {
      const request = await fetch(upload_daily_check_url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(to_send_data),
      });
      const resp = await request.json();
      // console.log(resp);

      Toast.show({ type: "success", text1: resp["status"] });
      setIsSaving(false);
      router.replace("/home");
    } catch (error) {
      console.log("ERROR SAVING DAILY CHECK:", error);
      setIsSaving(false);
      Toast.show({ type: "error", text1: "Failed saving daily check!" });
    }
  };

  // ------------------------ SUB-COMPONENTS ------------------------------
  const renderRow = (item: Item, isWorkout = false) => {
    const status = statusMap[item.key] ?? null;
    const color =
      status === "taken"
        ? takenColor
        : status === "missed"
          ? missedColor
          : accent;
    const tintBg =
      status === "taken"
        ? takenTint
        : status === "missed"
          ? missedTint
          : accentTint;

    return (
      <View
        key={item.key}
        style={[
          styles.card,
          status === "taken" && {
            borderColor: takenColor,
            backgroundColor: takenTint,
          },
          status === "missed" && {
            borderColor: missedColor,
            backgroundColor: missedTint,
          },
        ]}
      >
        <View style={styles.cardTop}>
          <View style={[styles.iconBadge, { backgroundColor: tintBg }]}>
            <Ionicons name={item.icon} size={18} color={color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemName}>{item.label}</Text>
            <Text style={styles.itemHint}>{item.hint}</Text>
          </View>
        </View>

        <View style={styles.toggleRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setStatus(item.key, "taken")}
            style={[
              styles.toggleBtn,
              status === "taken" && {
                backgroundColor: takenColor,
                borderColor: takenColor,
              },
            ]}
          >
            <Ionicons
              name="checkmark"
              size={16}
              color={status === "taken" ? "#0B0C10" : "#7C8593"}
            />
            <Text
              style={[
                styles.toggleText,
                status === "taken" && { color: "#0B0C10" },
              ]}
            >
              {isWorkout ? "Done" : "Taken"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setStatus(item.key, "missed")}
            style={[
              styles.toggleBtn,
              status === "missed" && {
                backgroundColor: missedColor,
                borderColor: missedColor,
              },
            ]}
          >
            <Ionicons
              name="close"
              size={16}
              color={status === "missed" ? "#0B0C10" : "#7C8593"}
            />
            <Text
              style={[
                styles.toggleText,
                status === "missed" && { color: "#0B0C10" },
              ]}
            >
              Missed
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // ------------------------ RENDER --------------------------------------
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0C10" }}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.8}
            onPress={goBack}
          >
            <Ionicons name="chevron-back" size={20} color="#fff" />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>

          {/* Header */}
          <Text style={styles.title}>Daily check</Text>
          <Text style={styles.subtitle}>
            {todayLabel} · {answeredCount}/{totalCount} logged
          </Text>

          {/* Progress bar */}
          <View style={styles.progressTrack}>
            <View
              style={[styles.progressFill, { width: `${progress * 100}%` }]}
            />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Meals */}
            <Text style={styles.sectionTitle}>Meals</Text>
            <View style={styles.list}>{MEALS.map((m) => renderRow(m))}</View>

            {/* Workout */}
            <Text style={styles.sectionTitle}>Workout</Text>
            <View style={styles.list}>{renderRow(WORKOUT, true)}</View>

            {/* Weight */}
            <Text style={styles.sectionTitle}>Weight</Text>
            <View style={styles.weightCard}>
              <View style={styles.weightLabelRow}>
                <Ionicons name="scale-outline" size={16} color={accent} />
                <Text style={styles.weightLabel}>Morning weight</Text>
              </View>
              <View style={styles.weightInputWrap}>
                <TextInput
                  style={styles.weightInput}
                  value={weight}
                  onChangeText={onWeightChange}
                  placeholder="0.0"
                  placeholderTextColor="#4A4E58"
                  keyboardType="decimal-pad"
                  maxLength={5}
                />
                <Text style={styles.weightUnit}>kg</Text>
              </View>
            </View>
          </ScrollView>

          {/* Save — fixed at bottom */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSave}
            disabled={!canSave}
            style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
          >
            {isSaving ? (
              <ActivityIndicator color="#0B0C10" />
            ) : (
              <>
                <Text
                  style={[
                    styles.saveButtonText,
                    !canSave && styles.saveButtonTextDisabled,
                  ]}
                >
                  {canSave
                    ? `Save daily check (${takenCount}/${totalCount} taken)`
                    : "Log at least one item to save"}
                </Text>
                {canSave && (
                  <Ionicons name="checkmark-done" size={18} color="#0B0C10" />
                )}
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      <Toast position="bottom" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    flex: 1,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 18,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7C8593",
    marginBottom: 14,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#1C1E26",
    overflow: "hidden",
    marginBottom: 20,
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: accent,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9AA0AC",
    marginTop: 8,
    marginBottom: 10,
  },
  list: {
    gap: 10,
    marginBottom: 12,
  },
  // Item card
  card: {
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    padding: 14,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
  },
  itemHint: {
    fontSize: 12,
    fontWeight: "500",
    color: "#7C8593",
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: "row",
    gap: 10,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2D36",
    backgroundColor: "#1C1E26",
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#9AA0AC",
  },
  // Weight
  weightCard: {
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    padding: 14,
  },
  weightLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  weightLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9AA0AC",
  },
  weightInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1C1E26",
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  weightInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: "800",
    color: "#fff",
    paddingVertical: 12,
  },
  weightUnit: {
    fontSize: 15,
    fontWeight: "700",
    color: accent,
    marginLeft: 6,
  },
  // Save button
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accent,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 14,
    gap: 8,
  },
  saveButtonDisabled: {
    backgroundColor: "#1C1E26",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0B0C10",
  },
  saveButtonTextDisabled: {
    color: "#7C8593",
  },
});
