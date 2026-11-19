import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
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

import { router, useLocalSearchParams } from "expo-router";
import { workout_session_url, get_week_day_url, upload_session_url } from "@/assets/constants/urls";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Toast from "react-native-toast-message";

// -----------------------------------------------------------------------
// Workout Session — same design system as the schedule / nutrition screens
// -----------------------------------------------------------------------

const accent = "#818CF8"; // indigo, matches Workout Tracker
const tint = "rgba(129,140,248,0.12)";
const doneAccent = "#34D399"; // green, for completed exercises
const doneTint = "rgba(52,211,153,0.12)";

type Exercise = {
  desc: string;
  exName: string;
  reps: string;
  sets: string;
};

type SessionData = {
  details: Record<string, Exercise>;
  name: string;
};

// Sorts keys like "1A", "1B", "2A", "5" into logical order:
// leading number first, then trailing letter (numbers with no letter go last within their number)
function sortExerciseKeys(keys: string[]) {
  return [...keys].sort((a, b) => {
    const numA = parseInt(a.match(/^\d+/)?.[0] || "0", 10);
    const numB = parseInt(b.match(/^\d+/)?.[0] || "0", 10);
    if (numA !== numB) return numA - numB;

    const letterA = a.match(/[A-Za-z]+$/)?.[0] || "";
    const letterB = b.match(/[A-Za-z]+$/)?.[0] || "";
    return letterA.localeCompare(letterB);
  });
}

export default function WorkoutSession() {
  const { id } = useLocalSearchParams<{ id: string }>();

  // ----------------------- USE STATES ---------------------------------
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});
  const [exerciseId, setExerciseId] = useState();
  const [weekNum, setWeekNum] = useState();
  const [day, setDay] = useState();
  const [dayOfWeek, setDayOfWeek] = useState();

  // Time taken inputs
  const [hours, setHours] = useState("");
  const [minutes, setMinutes] = useState("");

  const goBack = () => {
    router.back();
  };

  // ----------------------- USE EFFECTS --------------------------------
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        goBack();
        return true;
      },
    );
    return () => backHandler.remove();
  }, []);

  useEffect(() => {
    const getSessionData = async () => {
      setIsLoading(true);
      setNotFound(false);
      try {
        const exId = await AsyncStorage.getItem("exerciseId");
        setExerciseId(exId);
        const weeknber = await AsyncStorage.getItem("weekNum");
        setWeekNum(weeknber);
        const dayrequest = await fetch(
          get_week_day_url + `weekNum=${weeknber}&exerciseId=${exId}`,
        );
        const dayresp = await dayrequest.json();
        setDay(dayresp.data[0].day);
        setDayOfWeek(dayresp.data[0].day_of_week);
        const request = await fetch(workout_session_url + `exercise_key=${id}`);
        const resp = await request.json();

        if (request.ok && resp.status_code === 200) {
          const data: SessionData = resp.data || null;
          setSessionData(data);

          // Initialize every exercise as "not done"
          if (data?.details) {
            const initialMap: Record<string, boolean> = {};
            Object.keys(data.details).forEach((key) => {
              initialMap[key] = false;
            });
            setDoneMap(initialMap);
          }
        } else if (request.status === 404) {
          setNotFound(true);
          setSessionData(null);
        } else {
          console.log("Failed to load session data:", resp);
          setSessionData(null);
        }
      } catch (error) {
        console.log("ERROR fetching session data:", error);
        setSessionData(null);
      }
      setIsLoading(false);
    };
    if (id) getSessionData();
  }, [id]);

  // ------------------------ HELPERS -------------------------------------
  const orderedKeys = useMemo(() => {
    if (!sessionData?.details) return [];
    return sortExerciseKeys(Object.keys(sessionData.details));
  }, [sessionData]);

  // Function: toggle a single exercise's done/not-done state independently
  const toggleExercise = (key: string) => {
    setDoneMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Time input handlers: digits only, max 2 chars, minutes clamped to 59
  const onHoursChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, "").slice(0, 2);
    setHours(cleaned);
  };

  const onMinutesChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, "").slice(0, 2);
    if (cleaned !== "" && parseInt(cleaned, 10) > 59) {
      setMinutes("59");
    } else {
      setMinutes(cleaned);
    }
  };

  const doneCount = Object.values(doneMap).filter(Boolean).length;
  const totalCount = orderedKeys.length;

  // Function: handle "Finish Workout" press — logs every exercise + its status
  const handleFinishWorkout = async () => {
    if (!sessionData) return;
    const date = new Date();
    const formattedDate = date.toLocaleDateString("en-CA");
    setIsLoading(true);
    // console.log("Formatted Date: ", formattedDate);
    const log = Object.fromEntries(
      orderedKeys.map((key) => [
        sessionData.details[key].exName,
        doneMap[key] ? "Done" : "Not Done",
      ]),
    );

    // Format duration as "Xh Ym"
    const h = parseInt(hours || "0", 10);
    const m = parseInt(minutes || "0", 10);
    const totalTimeTaken = `${h}h ${m}m`;

    const to_send_data = {
      date: formattedDate,
      totalTimeTaken: totalTimeTaken, // e.g. "1h 30m"
      day: day,
      sessionTime: "evening",
      workoutName: sessionData.name,
      exercise: log,
      day_of_week: dayOfWeek,
      weekNumber: weekNum,
    };
    // console.log("SessionData: \n", sessionData);
    // console.log("To Send Data: \n", to_send_data);
    // console.log("ID: ", id);
    // console.log("Exercise ID: ", exerciseId);
    setIsLoading(false)
    try {
      const request = await fetch(upload_session_url,{
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(to_send_data)
      })

      const resp = await request.json()
      // console.log(resp)
      
      Toast.show({
        type: "success", // 'success' | 'error' | 'info'
        text1: resp['status'],
      });
    AsyncStorage.setItem("streak", String(resp['streak']));
    setIsLoading(false);
    router.replace("/home");

    } catch (error) {
      console.log("ERROR ADDING THE DATA.")
      Toast.show({
      type: "error", // 'success' | 'error' | 'info'
      text1: "Failed adding workout data!",
    });
    }

    
    goBack();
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
          <Text style={styles.loadingText}>Loading session...</Text>
        </View>
      </View>
    </Modal>
  );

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
            <Text style={styles.backButtonText}>Back to Schedule</Text>
          </TouchableOpacity>

          {isLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={accent} />
            </View>
          ) : sessionData ? (
            <>
              {/* Fixed header */}
              <View style={styles.headerRow}>
                <Text style={styles.title}>{sessionData.name}</Text>
              </View>
              <Text style={styles.subtitle}>
                {doneCount}/{totalCount} exercises completed
              </Text>

              {/* Scrollable exercise list */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.scrollContent}
              >
                <View style={styles.list}>
                  {orderedKeys.map((key) => {
                    const exercise = sessionData.details[key];
                    const isDone = !!doneMap[key];

                    return (
                      <TouchableOpacity
                        key={key}
                        activeOpacity={0.8}
                        onPress={() => toggleExercise(key)}
                        style={[
                          styles.exCard,
                          isDone && {
                            borderColor: doneAccent,
                            backgroundColor: doneTint,
                          },
                        ]}
                      >
                        <View style={styles.exCardTop}>
                          {/* Checkbox */}
                          <View
                            style={[
                              styles.checkbox,
                              isDone && {
                                backgroundColor: doneAccent,
                                borderColor: doneAccent,
                              },
                            ]}
                          >
                            {isDone && (
                              <Ionicons
                                name="checkmark"
                                size={14}
                                color="#0B0C10"
                              />
                            )}
                          </View>

                          {/* Key badge */}
                          <View
                            style={[
                              styles.keyBadge,
                              { backgroundColor: isDone ? doneTint : tint },
                            ]}
                          >
                            <Text
                              style={[
                                styles.keyBadgeText,
                                { color: isDone ? doneAccent : accent },
                              ]}
                            >
                              {key}
                            </Text>
                          </View>

                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.exName,
                                isDone && {
                                  textDecorationLine: "line-through",
                                  color: "#8A8F99",
                                },
                              ]}
                            >
                              {exercise.exName}
                            </Text>

                            {(exercise.sets || exercise.reps) && (
                              <View style={styles.metaRow}>
                                {exercise.sets ? (
                                  <View style={styles.metaPill}>
                                    <Text style={styles.metaPillText}>
                                      {exercise.sets} sets
                                    </Text>
                                  </View>
                                ) : null}
                                {exercise.reps ? (
                                  <View style={styles.metaPill}>
                                    <Text style={styles.metaPillText}>
                                      {exercise.reps} reps
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            )}
                          </View>
                        </View>

                        {exercise.desc ? (
                          <Text style={styles.exDesc}>{exercise.desc}</Text>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Time taken input */}
              <View style={styles.timeCard}>
                <View style={styles.timeLabelRow}>
                  <Ionicons name="time-outline" size={16} color={accent} />
                  <Text style={styles.timeLabel}>Total time taken</Text>
                </View>
                <View style={styles.timeInputsRow}>
                  <View style={styles.timeInputWrap}>
                    <TextInput
                      style={styles.timeInput}
                      value={hours}
                      onChangeText={onHoursChange}
                      placeholder="0"
                      placeholderTextColor="#4A4E58"
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                    <Text style={styles.timeUnit}>h</Text>
                  </View>
                  <View style={styles.timeInputWrap}>
                    <TextInput
                      style={styles.timeInput}
                      value={minutes}
                      onChangeText={onMinutesChange}
                      placeholder="0"
                      placeholderTextColor="#4A4E58"
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                    <Text style={styles.timeUnit}>m</Text>
                  </View>
                </View>
              </View>

              {/* Finish Workout — fixed at bottom */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleFinishWorkout}
                style={styles.finishButton}
              >
                <Text style={styles.finishButtonText}>Finish Workout</Text>
                <Ionicons name="checkmark-done" size={18} color="#0B0C10" />
              </TouchableOpacity>
            </>
          ) : (
            <View style={styles.loadingWrap}>
              <View style={[styles.emptyIconWrap, { backgroundColor: tint }]}>
                <Ionicons name="barbell-outline" size={28} color={accent} />
              </View>
              <Text style={styles.dayText}>
                {notFound
                  ? "No exercises found for this session"
                  : "Session not found"}
              </Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
      <LoadingSpinner />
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
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  dayText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#7C8593",
    textAlign: "center",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7C8593",
    marginBottom: 20,
  },
  // Scrollable list
  scrollContent: {
    paddingBottom: 16,
  },
  list: {
    gap: 10,
  },
  exCard: {
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    padding: 14,
  },
  exCardTop: {
    flexDirection: "row",
    alignItems: "center",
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
  keyBadge: {
    minWidth: 36,
    height: 32,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  keyBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  exName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: "row",
    gap: 8,
  },
  metaPill: {
    backgroundColor: "#1C1E26",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 7,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#9AA0AC",
  },
  exDesc: {
    fontSize: 12,
    fontWeight: "500",
    color: "#7C8593",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#22242C",
    lineHeight: 17,
  },
  // Time input
  timeCard: {
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    padding: 14,
    marginTop: 14,
  },
  timeLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  timeLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9AA0AC",
  },
  timeInputsRow: {
    flexDirection: "row",
    gap: 12,
  },
  timeInputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1C1E26",
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  timeInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    paddingVertical: 12,
  },
  timeUnit: {
    fontSize: 15,
    fontWeight: "700",
    color: accent,
    marginLeft: 6,
  },
  // Finish button
  finishButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: doneAccent,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 14,
    gap: 8,
  },
  finishButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0B0C10",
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
});