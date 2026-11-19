import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { router } from "expo-router";
import { workout_schedule_url } from "@/assets/constants/urls";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";
// -----------------------------------------------------------------------
// Workout Tracker — styled to match the Home / Nutrition design system
// -----------------------------------------------------------------------

const accent = "#818CF8"; // indigo, distinct from Nutrition's rose
const tint = "rgba(129,140,248,0.12)";

// Colors per workout "name" — cycles through the same palette family
const nameColors: Record<
  string,
  { accent: string; tint: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  "Chest & Back": {
    accent: "#FB7185",
    tint: "rgba(251,113,133,0.12)",
    icon: "body-outline",
  },
  "Shoulders & Arms": {
    accent: "#FBBF24",
    tint: "rgba(251,191,36,0.12)",
    icon: "barbell-outline",
  },
  Legs: {
    accent: "#34D399",
    tint: "rgba(52,211,153,0.12)",
    icon: "walk-outline",
  },
  "Cardio & Abs": {
    accent: "#818CF8",
    tint: "rgba(129,140,248,0.12)",
    icon: "heart-outline",
  },
  Rest: {
    accent: "#7C8593",
    tint: "rgba(124,133,147,0.12)",
    icon: "moon-outline",
  },
};

const getNameColor = (name: string) =>
  nameColors[name] || {
    accent: "#818CF8",
    tint: "rgba(129,140,248,0.12)",
    icon: "fitness-outline" as const,
  };

const DAY_ORDER = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const dayLabel = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

type WorkoutDay = {
  exKey: string;
  id: string;
  name: string;
};

type WeekData = Record<string, WorkoutDay>;
type ScheduleData = Record<string, WeekData>;

// Sorts "week1", "week2", ... "week12" numerically instead of alphabetically
function sortWeekKeys(keys: string[]) {
  return [...keys].sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ""), 10);
    const numB = parseInt(b.replace(/\D/g, ""), 10);
    return numA - numB;
  });
}

export default function WorkoutTracker() {
  // ----------------------- USE STATES ---------------------------------
  const [schedule, setSchedule] = useState<ScheduleData>({});
  // selectedWeek = the week actually applied (drives the exercise list)
  const [selectedWeek, setSelectedWeek] = useState<string | null>(null);
  // pendingWeek = what's chosen in the dropdown but not yet applied via "Set"
  const [pendingWeek, setPendingWeek] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [currDate, setCurrDate] = useState<string | null>(null);

  // ----------------------- USE EFFECTS --------------------------------
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        router.replace("/home");
        return true;
      },
    );
    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    const getWorkoutSchedule = async () => {
      setIsLoading(true);
      // Get the current date and set it in the variable.
      const currentDate = new Date().toLocaleDateString('en-US', {
        month: 'short', // "Nov"
        day: '2-digit',   // "16"
        year: 'numeric',  // "2026"
      });
      setCurrDate(currentDate)
      // Applies the schedule and selects the saved week (falls back to the first week)
      const applySchedule = (
        data: ScheduleData,
        savedWeekNum: string | null,
      ) => {
        setSchedule(data);

        const keys = sortWeekKeys(Object.keys(data));
        if (keys.length === 0) return;

        // The stored value is only the number (e.g. "3"), so match it to a
        // schedule key by its digits. Works for "week3", "Week_3", etc.
        const savedKey = savedWeekNum
          ? keys.find((k) => k.replace(/\D/g, "") === savedWeekNum)
          : undefined;

        setSelectedWeek(savedKey ?? keys[0]);
      };

      try {
        const weekNumber = await AsyncStorage.getItem("weekNum");
        const cachedSchedule = await AsyncStorage.getItem("workoutSchedule");

        // console.log(
        //   weekNumber
        //     ? `[+] Week number found: ${weekNumber}`
        //     : "[-] No Week set.",
        // );

        // 1. Check local storage first
        if (cachedSchedule) {
          // console.log("[+] Populating from local storage.");
          applySchedule(JSON.parse(cachedSchedule), weekNumber);
          return;
        }

        // 2. Nothing in local storage → fetch from server
        // console.log("[-] No local schedule found. Sending request to server.");

        const request = await fetch(workout_schedule_url);
        const resp = await request.json();

        if (request.ok && resp.status_code === 200) {
          const data: ScheduleData = resp.data || {};

          // 3. Save the actual schedule locally
          await AsyncStorage.setItem("workoutSchedule", JSON.stringify(data));

          // 4. Populate UI
          applySchedule(data, weekNumber);
        } else {
          console.log("Failed to load workout schedule:", resp);
        }
      } catch (error) {
        console.log("ERROR loading workout schedule:", error);
      } finally {
        setIsLoading(false);
      }
    };

    getWorkoutSchedule();
  }, []);

  // Reset the day selection whenever the week changes
  useEffect(() => {
    setSelectedDay(null);
  }, [selectedWeek]);

  // ------------------------ HELPERS -------------------------------------
  const weekKeys = useMemo(
    () => sortWeekKeys(Object.keys(schedule)),
    [schedule],
  );

  const weekLabel = (weekKey: string) => {
    const num = weekKey.replace(/\D/g, "");
    return `Week ${num}`;
  };

  // What the dropdown shows: the pending pick, or the applied week by default
  const dropdownWeek = pendingWeek ?? selectedWeek;

  const currentWeekData: WeekData | null = selectedWeek
    ? schedule[selectedWeek] || null
    : null;

  // Ordered list of [dayKey, dayData] for the selected week
  const orderedDays = useMemo(() => {
    if (!currentWeekData) return [];
    return DAY_ORDER.filter((day) => currentWeekData[day]).map((day) => [
      day,
      currentWeekData[day],
    ]) as [string, WorkoutDay][];
  }, [currentWeekData]);

  // Function: toggle a day's checkbox selection
  const toggleDay = (dayKey: string) => {
    setSelectedDay((prev) => (prev === dayKey ? null : dayKey));
  };

  // Function: open the history / report screen
  const getReport = () => {
    console.log("Getting the daily report!");
    router.push("/history");
  };

  const handleUpdateProgress = () => {
    console.log("Update progress clicked!");
    // console.log("Current Date: ", currDate)
    router.push('/daily-check')
  };

  // Function: handle "Set" week press — applies the week and saves its number
  const handleSetWeek = () => {
    if (!dropdownWeek) return;
    const weekNumber = dropdownWeek.replace(/\D/g, "");
    // console.log("Set week:", weekNumber);

    setSelectedWeek(dropdownWeek); // applies the week → list updates
    setPendingWeek(null); // nothing pending anymore
    AsyncStorage.setItem("weekNum", weekNumber);

    Toast.show({
      type: "success", // 'success' | 'error' | 'info'
      text1: "Week Number: " + weekNumber + " Set!",
    });
  };

  // Function: handle "Start Workout" press
  const handleStartWorkout = () => {
    if (!selectedWeek || !selectedDay || !currentWeekData) return;

    const exercise = currentWeekData[selectedDay];
    if (!exercise) return;
    AsyncStorage.setItem("exerciseId", exercise.id);
    // console.log("exKey:", exercise.exKey);
    // console.log(exercise);
    router.push(`/workout-session/${exercise.exKey}`);
  };

  // Loading Spinner Modal
  const LoadingSpinner = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isLoading}
      onRequestClose={() => {}}
    >
      <View style={styles.spinnerModalBackground}>
        <View style={styles.spinnerContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading schedule...</Text>
        </View>
      </View>
    </Modal>
  );

  // Week Picker Modal
  const WeekPickerModal = () => (
    <Modal
      animationType="fade"
      transparent={true}
      visible={isPickerOpen}
      onRequestClose={() => setIsPickerOpen(false)}
    >
      <TouchableOpacity
        style={styles.pickerBackdrop}
        activeOpacity={1}
        onPress={() => setIsPickerOpen(false)}
      >
        <View style={styles.pickerSheet}>
          <Text style={styles.pickerTitle}>Select Week</Text>
          <ScrollView
            style={{ maxHeight: 360 }}
            showsVerticalScrollIndicator={false}
          >
            {weekKeys.map((weekKey) => {
              const isSelected = weekKey === dropdownWeek;
              return (
                <TouchableOpacity
                  key={weekKey}
                  activeOpacity={0.8}
                  style={[
                    styles.pickerRow,
                    isSelected && styles.pickerRowSelected,
                  ]}
                  onPress={() => {
                    setPendingWeek(weekKey);
                    setIsPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerRowText,
                      isSelected && { color: accent },
                    ]}
                  >
                    {weekLabel(weekKey)}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark" size={18} color={accent} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0C10" }}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Header — fixed */}
        <View style={styles.headerRow}>
          <Text style={styles.title}>Workout Tracker</Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={getReport}
            style={styles.reportButton}
          >
            <Ionicons name="document-text-outline" size={20} color={accent} />
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>Your weekly training split</Text>

        {/* Week selector + Set button — fixed */}
        {weekKeys.length > 0 && (
          <View style={styles.weekRow}>
            <TouchableOpacity
              style={styles.weekSelector}
              activeOpacity={0.8}
              onPress={() => setIsPickerOpen(true)}
            >
              <View style={[styles.weekIconWrap, { backgroundColor: tint }]}>
                <Ionicons name="calendar-outline" size={18} color={accent} />
              </View>
              <Text style={styles.weekSelectorText}>
                {dropdownWeek ? weekLabel(dropdownWeek) : "Select a week"}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#7C8593" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              disabled={!dropdownWeek}
              onPress={handleSetWeek}
              style={[
                styles.setButton,
                !dropdownWeek && styles.setButtonDisabled,
              ]}
            >
              <Text
                style={[
                  styles.setButtonText,
                  !dropdownWeek && styles.setButtonTextDisabled,
                ]}
              >
                Set
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {!isLoading && weekKeys.length === 0 && (
          <View style={styles.emptyCard}>
            <View style={[styles.emptyIconWrap, { backgroundColor: tint }]}>
              <Ionicons name="barbell-outline" size={28} color={accent} />
            </View>
            <Text style={styles.emptyTitle}>No workout plan yet</Text>
            <Text style={styles.emptySubtitle}>
              Your weekly schedule will show up here
            </Text>
          </View>
        )}

        {/* Day list — this scrolls */}
        {orderedDays.length > 0 && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.list}>
              {orderedDays.map(([dayKey, item]) => {
                const nameColor = getNameColor(item.name);
                const isChecked = selectedDay === dayKey;
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.8}
                    onPress={() => toggleDay(dayKey)}
                    style={[
                      styles.dayCard,
                      isChecked && {
                        borderColor: accent,
                        backgroundColor: tint,
                      },
                    ]}
                  >
                    {/* Checkbox */}
                    <View
                      style={[
                        styles.checkbox,
                        isChecked && {
                          backgroundColor: accent,
                          borderColor: accent,
                        },
                      ]}
                    >
                      {isChecked && (
                        <Ionicons name="checkmark" size={14} color="#0B0C10" />
                      )}
                    </View>

                    <View
                      style={[
                        styles.dayBadge,
                        { backgroundColor: nameColor.tint },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayBadgeText,
                          { color: nameColor.accent },
                        ]}
                      >
                        {dayKey.slice(0, 3).toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.dayText}>
                      <Text style={styles.dayLabel}>{dayLabel(dayKey)}</Text>
                      <View
                        style={[
                          styles.typePill,
                          { backgroundColor: nameColor.tint },
                        ]}
                      >
                        <Text
                          style={[
                            styles.typePillText,
                            { color: nameColor.accent },
                          ]}
                        >
                          {item.name}
                        </Text>
                      </View>
                    </View>

                    <Ionicons
                      name={nameColor.icon}
                      size={20}
                      color={nameColor.accent}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        )}

        {/* Start Workout — fixed at bottom */}
        {orderedDays.length > 0 && (
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!selectedDay}
            onPress={handleStartWorkout}
            style={[
              styles.startButton,
              !selectedDay && styles.startButtonDisabled,
            ]}
          >
            <Text
              style={[
                styles.startButtonText,
                !selectedDay && styles.startButtonTextDisabled,
              ]}
            >
              Start Workout
            </Text>
            <Ionicons
              name="arrow-forward"
              size={18}
              color={selectedDay ? "#0B0C10" : "#7C8593"}
            />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleUpdateProgress}
          style={[styles.startButton]}
        >
          <Text style={[styles.startButtonText]}>Daily Checkin</Text>
          <Ionicons name="arrow-forward" size={18} color={"#0B0C10"} />
        </TouchableOpacity>
      </View>
      <LoadingSpinner />
      <WeekPickerModal />
      <Toast position="bottom" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  reportButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tint,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7C8593",
    marginBottom: 18,
  },
  // Week selector + Set button
  weekRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  weekSelector: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  weekIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  weekSelectorText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
  },
  setButton: {
    backgroundColor: accent,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  setButtonDisabled: {
    backgroundColor: "#15171D",
    borderWidth: 1,
    borderColor: "#22242C",
  },
  setButtonText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0B0C10",
  },
  setButtonTextDisabled: {
    color: "#7C8593",
  },
  // Empty state
  emptyCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#15171D",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
    textAlign: "center",
  },
  // Scrollable day list
  scrollContent: {
    paddingBottom: 16,
  },
  list: {
    gap: 10,
  },
  dayCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#3A3D46",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  dayBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  dayBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  dayText: {
    flex: 1,
    gap: 6,
  },
  dayLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
  },
  typePill: {
    alignSelf: "flex-start",
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 8,
  },
  typePillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  // Start Workout button
  startButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accent,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 14,
    gap: 8,
  },
  startButtonDisabled: {
    backgroundColor: "#15171D",
    borderWidth: 1,
    borderColor: "#22242C",
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0B0C10",
  },
  startButtonTextDisabled: {
    color: "#7C8593",
  },
  // Loading Spinner
  spinnerModalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  spinnerContainer: {
    backgroundColor: "#15171D",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#22242C",
  },
  loadingText: {
    color: "#fff",
    marginTop: 10,
    fontSize: 14,
    fontWeight: "600",
  },
  // Week picker modal
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  pickerSheet: {
    backgroundColor: "#15171D",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: "#22242C",
    padding: 20,
    paddingBottom: 32,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 14,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  pickerRowSelected: {
    backgroundColor: tint,
  },
  pickerRowText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
});