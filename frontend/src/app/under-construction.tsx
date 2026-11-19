import {
  Animated,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef } from "react";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const STATUS = {
  done: { label: "Done", color: "#34D399", tint: "rgba(52,211,153,0.12)" },
  progress: {
    label: "In progress",
    color: "#FBBF24",
    tint: "rgba(251,191,36,0.12)",
  },
  pending: {
    label: "Up next",
    color: "#7C8593",
    tint: "rgba(124,133,147,0.12)",
  },
} as const;

const steps: {
  key: string;
  label: string;
  icon: IconName;
  status: keyof typeof STATUS;
}[] = [
  { key: "design", label: "Design", icon: "color-palette-outline", status: "done" },
  { key: "dev", label: "Development", icon: "code-slash-outline", status: "progress" },
  { key: "test", label: "Testing", icon: "flask-outline", status: "pending" },
];

export default function UnderConstruction() {
  // Optional: router.push({ pathname: "/under-construction", params: { title: "Workout Tracker" } })
  const { title } = useLocalSearchParams<{ title?: string }>();

  // Gentle pulse on the hero icon
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B0C10" }}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.8}
            onPress={() => router.back()}
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>{title ?? "Coming soon"}</Text>
          <View style={styles.backBtn} />
        </View>

        {/* Hero */}
        <View style={styles.hero}>
          <Animated.View
            style={[styles.heroIconWrap, { transform: [{ scale: pulse }] }]}
          >
            <Ionicons name="construct-outline" size={44} color="#FBBF24" />
          </Animated.View>
          <Text style={styles.heroTitle}>Under construction</Text>
          <Text style={styles.heroSubtitle}>
            We're working hard to bring this space to life. Check back soon!
          </Text>
        </View>

        <Text style={styles.sectionLabel}>PROGRESS</Text>

        <View style={styles.card}>
          {steps.map((step, i) => {
            const s = STATUS[step.status];
            return (
              <View key={step.key}>
                {i > 0 && <View style={styles.divider} />}
                <View style={styles.row}>
                  <View style={[styles.rowIcon, { backgroundColor: s.tint }]}>
                    <Ionicons name={step.icon} size={20} color={s.color} />
                  </View>
                  <Text style={styles.rowLabel}>{step.label}</Text>
                  <View style={[styles.badge, { backgroundColor: s.tint }]}>
                    <Text style={[styles.badgeText, { color: s.color }]}>
                      {s.label}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Footer button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.homeBtn}
            activeOpacity={0.85}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={18} color="#FBBF24" />
            <Text style={styles.homeBtnText}>Take me back</Text>
          </TouchableOpacity>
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
    marginBottom: 32,
  },
  backBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.3,
  },

  /* Hero */
  hero: {
    alignItems: "center",
    marginBottom: 36,
  },
  heroIconWrap: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: "rgba(251,191,36,0.12)",
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7C8593",
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 16,
  },

  /* Progress card */
  sectionLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4B4F5A",
    letterSpacing: 1.2,
    marginBottom: 14,
  },
  card: {
    backgroundColor: "#15171D",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 8,
    paddingHorizontal: 18,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: "#22242C",
  },

  /* Footer */
  footer: {
    marginTop: "auto",
    marginBottom: 8,
  },
  homeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "rgba(251,191,36,0.12)",
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.25)",
    borderRadius: 16,
    paddingVertical: 15,
  },
  homeBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#FBBF24",
  },
});