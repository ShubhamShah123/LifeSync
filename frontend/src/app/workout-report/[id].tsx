import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { router, useLocalSearchParams } from "expo-router";
import { workout_report_url } from "@/assets/constants/urls";

// -----------------------------------------------------------------------
// Workout Report — styled to match the Workout Tracker design system
// -----------------------------------------------------------------------
const accent = "#818CF8";
const tint = "rgba(129,140,248,0.12)";
const green = "#34D399";
const greenTint = "rgba(52,211,153,0.12)";

type ReportData = {
  name: string;
  day_of_week: string;
  date: string;
  total_time_taken: string;
  weight: string;
  details: {
    workout_status: string;
    workout: Record<string, string>;
    nutrition: {
      preworkout: string;
      breakfast: string;
      lunch: string;
      snack: string;
      dinner: string;
    };
  };
};

const nutritionLabels: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  preworkout: { label: "Pre-Workout", icon: "flash-outline" },
  breakfast: { label: "Breakfast", icon: "sunny-outline" },
  lunch: { label: "Lunch", icon: "restaurant-outline" },
  snack: { label: "Snack", icon: "nutrition-outline" },
  dinner: { label: "Dinner", icon: "moon-outline" },
};

const isDone = (value: string) =>
  (value || "").toLowerCase() === "taken" || (value || "").toLowerCase() === "done";

export default function WorkoutReport() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const getReport = async () => {
      if (!id) return;
      setIsLoading(true);
      setHasError(false);
      try {
        const request = await fetch(`${workout_report_url}?h_key=${id}`);
        const resp = await request.json();

        if (request.ok && resp.status_code === 200) {
          setReport(resp.data);
        } else {
          console.log("Failed to load report:", resp);
          setHasError(true);
        }
      } catch (error) {
        console.log("ERROR loading report:", error);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };
    getReport();
  }, [id]);

  const workoutEntries = report ? Object.entries(report.details.workout) : [];
  const nutritionEntries = report
    ? (Object.entries(report.details.nutrition) as [keyof typeof nutritionLabels, string][])
    : [];

  const LoadingSpinner = () => (
    <Modal animationType="fade" transparent visible={isLoading} onRequestClose={() => {}}>
      <View style={styles.spinnerModalBackground}>
        <View style={styles.spinnerContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading report...</Text>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0C10" }}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Workout Report</Text>
          <View style={styles.backButton} />
        </View>

        {/* Error state */}
        {!isLoading && hasError && (
          <View style={styles.emptyCard}>
            <View style={[styles.emptyIconWrap, { backgroundColor: "rgba(251,113,133,0.12)" }]}>
              <Ionicons name="alert-circle-outline" size={28} color="#FB7185" />
            </View>
            <Text style={styles.emptyTitle}>Couldn't load report</Text>
            <Text style={styles.emptySubtitle}>Check your connection and try again</Text>
          </View>
        )}

        {/* Report content */}
        {!isLoading && !hasError && report && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Summary card */}
            <View style={styles.summaryCard}>
              <View style={[styles.summaryIconWrap, { backgroundColor: tint }]}>
                <Ionicons name="body-outline" size={26} color={accent} />
              </View>
              <Text style={styles.summaryName}>{report.name}</Text>
              <Text style={styles.summaryDate}>
                {report.day_of_week} · {report.date}
              </Text>

              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Ionicons name="time-outline" size={18} color={accent} />
                  <Text style={styles.statValue}>{report.total_time_taken || "—"}</Text>
                  <Text style={styles.statLabel}>Duration</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Ionicons name="scale-outline" size={18} color={accent} />
                  <Text style={styles.statValue}>
                    {report.weight ? `${report.weight} kg` : "—"}
                  </Text>
                  <Text style={styles.statLabel}>Body Weight</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Ionicons
                    name={isDone(report.details.workout_status) ? "checkmark-circle" : "close-circle-outline"}
                    size={18}
                    color={isDone(report.details.workout_status) ? green : "#7C8593"}
                  />
                  <Text style={styles.statValue}>
                    {isDone(report.details.workout_status) ? "Completed" : "Skipped"}
                  </Text>
                  <Text style={styles.statLabel}>Status</Text>
                </View>
              </View>
            </View>

            {/* Exercises */}
            <Text style={styles.sectionLabel}>Exercises</Text>
            <View style={styles.list}>
              {workoutEntries.map(([exercise, status]) => {
                const done = isDone(status);
                return (
                  <View key={exercise} style={styles.itemCard}>
                    <View
                      style={[
                        styles.itemIconWrap,
                        { backgroundColor: done ? greenTint : "#1B1D24" },
                      ]}
                    >
                      <Ionicons
                        name={done ? "checkmark" : "close"}
                        size={16}
                        color={done ? green : "#7C8593"}
                      />
                    </View>
                    <Text style={styles.itemLabel}>{exercise}</Text>
                    <Text
                      style={[
                        styles.itemStatus,
                        { color: done ? green : "#7C8593" },
                      ]}
                    >
                      {status}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Nutrition */}
            <Text style={styles.sectionLabel}>Nutrition</Text>
            <View style={styles.list}>
              {nutritionEntries.map(([key, status]) => {
                const meta = nutritionLabels[key] || {
                  label: key,
                  icon: "ellipse-outline" as const,
                };
                const done = isDone(status);
                return (
                  <View key={key} style={styles.itemCard}>
                    <View
                      style={[
                        styles.itemIconWrap,
                        { backgroundColor: done ? greenTint : "#1B1D24" },
                      ]}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={16}
                        color={done ? green : "#7C8593"}
                      />
                    </View>
                    <Text style={styles.itemLabel}>{meta.label}</Text>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: done ? greenTint : "#1B1D24" },
                      ]}
                    >
                      <Text style={[styles.statusPillText, { color: done ? green : "#7C8593" }]}>
                        {done ? "Taken" : "Missed"}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>
      <LoadingSpinner />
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
    marginBottom: 20,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  // Empty / error state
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
  scrollContent: {
    paddingBottom: 24,
  },
  // Summary card
  summaryCard: {
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 24,
    paddingHorizontal: 20,
    marginBottom: 22,
  },
  summaryIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  summaryName: {
    fontSize: 19,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 4,
  },
  summaryDate: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: "#22242C",
  },
  statValue: {
    fontSize: 14,
    fontWeight: "800",
    color: "#fff",
  },
  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#7C8593",
  },
  // Sections
  sectionLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#7C8593",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 10,
    marginTop: 4,
  },
  list: {
    gap: 8,
    marginBottom: 22,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  itemIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  itemLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  itemStatus: {
    fontSize: 12,
    fontWeight: "700",
  },
  statusPill: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  // Loading spinner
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