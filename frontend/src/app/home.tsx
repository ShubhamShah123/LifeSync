import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  BackHandler
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { router } from "expo-router";
import { useEffect, useState } from "react";

// -----------------------------------------------------------------------
// Home screen — shown after successful login
// Each feature gets its own accent color for quick visual recognition
// -----------------------------------------------------------------------

const menuItems = [
  {
    key: "grocery",
    label: "Grocery List",
    subtitle: "Plan and track what you need",
    icon: "cart-outline" as const,
    route: "/grocery-list",
    accent: "#34D399", // emerald
    tint: "rgba(52,211,153,0.12)",
  },
  {
    key: "finance",
    label: "Finance Tracker",
    subtitle: "Keep an eye on your spending",
    icon: "wallet-outline" as const,
    route: "/finance-tracker",
    accent: "#FBBF24", // amber
    tint: "rgba(251,191,36,0.12)",
  },
  {
    key: "workout",
    label: "Workout Tracker",
    subtitle: "Log your sessions and progress",
    icon: "barbell-outline" as const,
    route: "/workout-tracker",
    accent: "#818CF8", // indigo
    tint: "rgba(129,140,248,0.12)",
  },
  {
    key: "nutrition",
    label: "Nutrition Tracker",
    subtitle: "Log and track the meals",
    icon: "fast-food-outline" as const,
    route: "/nutrition-tracker",
    accent: "#FB7185",
    tint: "rgba(251,113,133,0.12)",
  }
] as const;

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

export default function Home() {
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        BackHandler.exitApp();
        return true;
      },
    );
    return () => backHandler.remove();
  }, []);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0C10" }}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <Text style={styles.title}>Let's get started</Text>
          </View>
        </View>

        {/* Section label */}
        <Text style={styles.sectionLabel}>YOUR SPACES</Text>

        {/* Menu */}
        <View style={styles.menu}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.85}
              onPress={() => router.push(item.route as any)}
            >
              <View style={styles.card}>
                <View
                  style={[styles.iconWrap, { backgroundColor: item.tint }]}
                >
                  <Ionicons name={item.icon} size={24} color={item.accent} />
                </View>
                <View style={styles.cardText}>
                  <Text style={styles.cardTitle}>{item.label}</Text>
                  <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                </View>
                <View
                  style={[styles.chevronWrap, { backgroundColor: item.tint }]}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={item.accent}
                  />
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Footer accent line */}
        <View style={styles.footer}>
          <View style={styles.footerDot} />
          <Text style={styles.footerText}>All synced</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    flex: 1,
    marginTop: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 36,
  },
  greeting: {
    fontSize: 14,
    fontWeight: "600",
    color: "#7C8593",
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#6366F1",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#6366F1",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  avatarText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4B4F5A",
    letterSpacing: 1.2,
    marginBottom: 14,
  },
  menu: {
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 18,
    paddingHorizontal: 18,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  iconWrap: {
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  cardText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 3,
  },
  cardSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
  },
  chevronWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: "auto",
    marginBottom: 8,
  },
  footerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#34D399",
    marginRight: 8,
  },
  footerText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4B4F5A",
  },
});