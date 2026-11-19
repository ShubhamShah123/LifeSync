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
import { workout_history_url } from "@/assets/constants/urls";

// -----------------------------------------------------------------------
// Workout History — styled to match the Workout Tracker design system
// -----------------------------------------------------------------------
const accent = "#818CF8";
const tint = "rgba(129,140,248,0.12)";

type HistoryEntry = {
  h_date: string; // e.g. "Dec 29, 2025"
  h_key: string;
};

type HistoryResponse = {
  status: string;
  status_code: number;
  data: HistoryEntry[];
};

type GroupedHistory = {
  month: string; // e.g. "December 2025"
  entries: HistoryEntry[];
};

export default function WorkoutHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const goBack = () => {
    router.replace('/home')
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
    const getHistory = async () => {
      setIsLoading(true);
      setHasError(false);
      try {
        const request = await fetch(workout_history_url);
        const resp: HistoryResponse = await request.json();

        if (request.ok && resp.status_code === 200) {
          setHistory(resp.data || []);
        } else if (request.status === 204) {
          setHistory([]);
        } else {
          console.log("Failed to load workout history:", resp);
          setHasError(true);
        }
      } catch (error) {
        console.log("ERROR loading workout history:", error);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    };
    getHistory();
  }, []);

  // Sort newest -> oldest and group by month
  const groupedHistory: GroupedHistory[] = useMemo(() => {
    const sorted = [...history].sort(
      (a, b) => new Date(b.h_date).getTime() - new Date(a.h_date).getTime(),
    );

    const groups: Record<string, HistoryEntry[]> = {};
    sorted.forEach((entry) => {
      const date = new Date(entry.h_date);
      const monthKey = date.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
      });
      if (!groups[monthKey]) groups[monthKey] = [];
      groups[monthKey].push(entry);
    });
    // console.log("Groups:\n",groups)
    return Object.entries(groups).map(([month, entries]) => ({
      month,
      entries,
    }));
  }, [history]);


  const handleEntryPress = (h_key: string) => {
    router.push(`/workout-report/${h_key}`);
    // console.log("Hisotyr CLicked: ", h_key)
  };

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
          <Text style={styles.loadingText}>Loading history...</Text>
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
            onPress={goBack}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Workout History</Text>
          <View style={styles.backButton} />
        </View>
        <Text style={styles.subtitle}>Your completed sessions</Text>

        {/* Empty state */}
        {!isLoading && !hasError && groupedHistory.length === 0 && (
          <View style={styles.emptyCard}>
            <View style={[styles.emptyIconWrap, { backgroundColor: tint }]}>
              <Ionicons name="time-outline" size={28} color={accent} />
            </View>
            <Text style={styles.emptyTitle}>No history yet</Text>
            <Text style={styles.emptySubtitle}>
              Completed workouts will show up here
            </Text>
          </View>
        )}

        {/* Error state */}
        {!isLoading && hasError && (
          <View style={styles.emptyCard}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: "rgba(251,113,133,0.12)" },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={28} color="#FB7185" />
            </View>
            <Text style={styles.emptyTitle}>Couldn't load history</Text>
            <Text style={styles.emptySubtitle}>
              Check your connection and try again
            </Text>
          </View>
        )}

        {/* History list */}
        {groupedHistory.length > 0 && (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {groupedHistory.map((group) => (
              <View key={group.month} style={styles.monthGroup}>
                {/* <Text style={styles.monthLabel}>{group.month}</Text> */}
                <View style={styles.list}>
                  {group.entries.map((entry) => (
                    <TouchableOpacity
                      key={entry.h_key}
                      activeOpacity={0.8}
                      onPress={() => handleEntryPress(entry.h_key)}
                      style={styles.entryCard}
                    >
                      <View style={styles.dateBadge}>
                        <Ionicons name="document-text-outline" size={20} color={accent} />
                      </View>
                      <View style={styles.entryText}>
                        <Text style={styles.entryLabel}>{entry.h_date}</Text>
                        <Text style={styles.entrySubLabel}>
                          Tap to view session
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#7C8593"
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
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
    marginBottom: 4,
  },
  backButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7C8593",
    marginBottom: 20,
    textAlign: "center",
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
  // List
  scrollContent: {
    paddingBottom: 24,
  },
  monthGroup: {
    marginBottom: 22,
  },
  monthLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#7C8593",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  list: {
    gap: 10,
  },
  entryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  dateBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    backgroundColor: tint,
  },
  dateBadgeDay: {
    fontSize: 10,
    fontWeight: "800",
    color: accent,
    letterSpacing: 0.5,
  },
  dateBadgeNumber: {
    fontSize: 15,
    fontWeight: "800",
    color: accent,
  },
  entryText: {
    flex: 1,
    gap: 3,
  },
  entryLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
  },
  entrySubLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: "#7C8593",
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
