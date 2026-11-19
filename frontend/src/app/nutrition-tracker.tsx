import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { router } from "expo-router";
import { meals_schedule_url } from "@/assets/constants/urls";

// -----------------------------------------------------------------------
// Nutrition Tracker — styled to match the home screen's design system
// -----------------------------------------------------------------------

const accent = "#FB7185"; // rose, same as its card on Home
const tint = "rgba(251,113,133,0.12)";

// Type-based accents, reusing the same palette from Home's other cards
const typeColors: Record<string, { accent: string; tint: string }> = {
  "Low-Carb": { accent: "#34D399", tint: "rgba(52,211,153,0.12)" },
  "High-Carb": { accent: "#FBBF24", tint: "rgba(251,191,36,0.12)" },
  "Rest-Day": { accent: "#818CF8", tint: "rgba(129,140,248,0.12)" },
};

const getTypeColor = (type: string) =>
  typeColors[type] || { accent: "#7C8593", tint: "rgba(124,133,147,0.12)" };

type MealDay = {
  id: number;
  day: string;
  type: string;
  num_meals: number;
};

export default function NutritionTracker() {
  // ----------------------- USE STATES ---------------------------------
  const [mealSchedule, setMealSchedule] = useState<MealDay[]>([]);
  const [isLoading, setIsLoading] = useState(false);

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
    const getMealSchedule = async () => {
      setIsLoading(true);
      try {
        const request = await fetch(meals_schedule_url);
        const resp = await request.json();

        if (request.ok) {
          setMealSchedule(resp.data || []);
        } else {
          console.log("Failed to load meal schedule:", resp);
        }
      } catch (error) {
        console.log("ERROR fetching meal schedule:", error);
      }
      setIsLoading(false);
    };
    getMealSchedule();
  }, []);

  // ------------------------ FUNCTIONS ----------------------------------
  // Function: Handle tapping a day card
  const openDay = (item: MealDay) => {
    // TODO: navigate to a day-detail screen, e.g.:
    // console.log("Tapped:", item.day, item.id);
    router.push(`/nutrition-details/${item.id}`)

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
          <Text style={styles.loadingText}>Loading meals...</Text>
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
          <Text style={styles.title}>Nutrition Tracker</Text>
        </View>

        <Text style={styles.subtitle}>Log and track your meals</Text>

        {!isLoading && mealSchedule.length === 0 && (
          <View style={styles.emptyCard}>
            <View style={[styles.emptyIconWrap, { backgroundColor: tint }]}>
              <Ionicons name="restaurant-outline" size={28} color={accent} />
            </View>
            <Text style={styles.emptyTitle}>Nothing logged yet</Text>
            <Text style={styles.emptySubtitle}>
              Meals you add will show up here
            </Text>
          </View>
        )}

        {mealSchedule.length > 0 && (
          <View style={styles.list}>
            {mealSchedule.map((item) => {
              const typeColor = getTypeColor(item.type);
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  onPress={() => openDay(item)}
                  style={styles.dayCard}
                >
                  <View
                    style={[
                      styles.dayBadge,
                      { backgroundColor: typeColor.tint },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayBadgeText,
                        { color: typeColor.accent },
                      ]}
                    >
                      {item.day.slice(0, 3).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.dayText}>
                    <Text style={styles.dayLabel}>{item.day}</Text>
                    <View
                      style={[
                        styles.typePill,
                        { backgroundColor: typeColor.tint },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typePillText,
                          { color: typeColor.accent },
                        ]}
                      >
                        {item.type}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.mealCountWrap}>
                    <Ionicons
                      name="restaurant-outline"
                      size={14}
                      color="#7C8593"
                      style={{ marginBottom: 2 }}
                    />
                    <Text style={styles.mealCountValue}>
                      {item.num_meals}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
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
    marginBottom: 12,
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
    marginBottom: 28,
  },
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
    marginTop: 12,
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
  // Meal schedule list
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
  mealCountWrap: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 36,
  },
  mealCountValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#fff",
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