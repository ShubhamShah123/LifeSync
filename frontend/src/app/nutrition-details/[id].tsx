import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { router, useLocalSearchParams } from "expo-router";
import { meal_details_url } from "@/assets/constants/urls";

// -----------------------------------------------------------------------
// Nutrition Day Details — same design system as the schedule screen
// -----------------------------------------------------------------------

const typeColors: Record<string, { accent: string; tint: string }> = {
  "Low-Carb": { accent: "#34D399", tint: "rgba(52,211,153,0.12)" },
  "High-Carb": { accent: "#FBBF24", tint: "rgba(251,191,36,0.12)" },
  "Rest-Day": { accent: "#818CF8", tint: "rgba(129,140,248,0.12)" },
};

const getTypeColor = (type: string) =>
  typeColors[type] || { accent: "#7C8593", tint: "rgba(124,133,147,0.12)" };

const mealTypeColors: Record<string, { accent: string; tint: string; icon: keyof typeof Ionicons.glyphMap }> = {
  Breakfast: { accent: "#FBBF24", tint: "rgba(251,191,36,0.12)", icon: "sunny-outline" },
  Lunch: { accent: "#FB7185", tint: "rgba(251,113,133,0.12)", icon: "restaurant-outline" },
  Dinner: { accent: "#818CF8", tint: "rgba(129,140,248,0.12)", icon: "moon-outline" },
  Snack: { accent: "#34D399", tint: "rgba(52,211,153,0.12)", icon: "nutrition-outline" },
  "---": { accent: "#7C8593", tint: "rgba(124,133,147,0.12)", icon: "barbell-outline" },
};

const getMealTypeColor = (type: string) =>
  mealTypeColors[type] || { accent: "#FB7185", tint: "rgba(251,113,133,0.12)", icon: "restaurant-outline" as const };

type MealDetail = {
  meal_name: string;
  meal_type: string;
  recipe?: string[];
};

type DayDetails = {
  day: string;
  type: string;
  details: MealDetail[];
};

export default function NutritionDetails() {
  // File is [id].tsx — id is the numeric string (e.g. "1", "2") sent from
  // the schedule screen. The FastAPI route names its param "day" but it's
  // really just the DB key, and that key is this numeric id here.
  const { id } = useLocalSearchParams<{ id: string }>();

  const [dayData, setDayData] = useState<DayDetails | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const goBack = () => {
    router.back();
  };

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
    const getDayDetails = async () => {
      setIsLoading(true);
      setNotFound(false);
      let meals_url = meal_details_url + id
      try {
        const request = await fetch(meals_url);
        const resp = await request.json();

        if (request.ok && resp.status_code === 200) {
          setDayData(resp.data || null);
        } else if (request.status === 404) {
          // Backend returns { status_code: 404, data: [] } when nothing exists yet
          setNotFound(true);
          setDayData(null);
        } else {
          console.log("Failed to load day details:", resp);
          setDayData(null);
        }
      } catch (error) {
        console.log("ERROR fetching day details:", error);
        setDayData(null);
      }
      setIsLoading(false);
    };
    if (id) getDayDetails();
  }, [id]);

  const dayTypeColor = dayData ? getTypeColor(dayData.type) : getTypeColor("");

  return (
  <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0C10" }}>
    <StatusBar barStyle="light-content" />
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
          <ActivityIndicator size="large" color="#FB7185" />
        </View>
      ) : dayData ? (
        <>
          {/* Fixed header — day name, type pill, subtitle */}
          <View style={styles.headerRow}>
            <Text style={styles.title}>{dayData.day}</Text>
            <View
              style={[styles.typePill, { backgroundColor: dayTypeColor.tint }]}
            >
              <Text style={[styles.typePillText, { color: dayTypeColor.accent }]}>
                {dayData.type}
              </Text>
            </View>
          </View>

          <Text style={styles.subtitle}>
            {dayData.details.length} meals scheduled
          </Text>

          {/* Only this scrolls */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.list}>
              {dayData.details.map((meal, index) => {
                const mealColor = getMealTypeColor(meal.meal_type);
                const hasRecipe = meal.recipe && meal.recipe.length > 0;

                return (
                  <View key={`${meal.meal_name}-${index}`} style={styles.mealCard}>
                    <View style={styles.mealCardHeader}>
                      <View
                        style={[
                          styles.mealIconWrap,
                          { backgroundColor: mealColor.tint },
                        ]}
                      >
                        <Ionicons
                          name={mealColor.icon}
                          size={18}
                          color={mealColor.accent}
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={styles.mealName}>{meal.meal_name}</Text>
                        {meal.meal_type !== "---" && (
                          <View
                            style={[
                              styles.mealTypePill,
                              { backgroundColor: mealColor.tint },
                            ]}
                          >
                            <Text
                              style={[
                                styles.mealTypePillText,
                                { color: mealColor.accent },
                              ]}
                            >
                              {meal.meal_type}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    {hasRecipe && (
                      <View style={styles.recipeList}>
                        {meal.recipe!.map((ingredient, i) => (
                          <View key={i} style={styles.recipeRow}>
                            <View
                              style={[
                                styles.recipeDot,
                                { backgroundColor: mealColor.accent },
                              ]}
                            />
                            <Text style={styles.recipeText}>{ingredient}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </>
      ) : (
        <View style={styles.loadingWrap}>
          <View style={[styles.emptyIconWrap, { backgroundColor: "rgba(251,113,133,0.12)" }]}>
            <Ionicons name="restaurant-outline" size={28} color="#FB7185" />
          </View>
          <Text style={styles.dayText}>
            {notFound ? "No meals logged for this day" : "Day not found"}
          </Text>
        </View>
      )}
    </View>
  </SafeAreaView>
);
}

const styles = StyleSheet.create({
  container: { padding: 24, flex: 1 },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 18,
  },
  backButtonText: { fontSize: 15, fontWeight: "600", color: "#fff", marginLeft: 2 },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  dayText: { fontSize: 15, fontWeight: "600", color: "#7C8593", textAlign: "center" },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 },
  title: { fontSize: 26, fontWeight: "800", color: "#fff", letterSpacing: -0.5 },
  subtitle: { fontSize: 14, fontWeight: "500", color: "#7C8593", marginBottom: 24 },
  typePill: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  typePillText: { fontSize: 12, fontWeight: "700" },
  list: { gap: 12 },
  mealCard: {
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    padding: 14,
  },
  mealCardHeader: { flexDirection: "row", alignItems: "center" },
  mealIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  mealName: { fontSize: 15, fontWeight: "700", color: "#fff", marginBottom: 5 },
  mealTypePill: { alignSelf: "flex-start", paddingVertical: 3, paddingHorizontal: 9, borderRadius: 8 },
  mealTypePillText: { fontSize: 11, fontWeight: "700" },
  recipeList: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#22242C",
    gap: 8,
  },
  recipeRow: { flexDirection: "row", alignItems: "center" },
  recipeDot: { width: 5, height: 5, borderRadius: 3, marginRight: 10 },
  recipeText: { fontSize: 13, fontWeight: "500", color: "#C9CDD4", flex: 1 },

  scrollContent: { paddingBottom: 32,},
});