
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { get_profile_url } from "@/assets/constants/urls";

type UserProfile = {
  email: string;
  is_active: boolean;
  is_verified: boolean;
  streak_count: number;
};

type ProfileResponse = {
  message: string;
  status_code: number;
  data: UserProfile[];
};

/* ---------------- Rank system ---------------- */

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const RANK_DEFS: {
  name: string;
  perStar: number;
  stars: number;
  color: string;
  icon: IconName;
}[] = [
  { name: "Herald", perStar: 2, stars: 5, color: "#A8A29E", icon: "shield-outline" },
  { name: "Guardian", perStar: 3, stars: 5, color: "#34D399", icon: "shield-half" },
  { name: "Crusader", perStar: 4, stars: 5, color: "#38BDF8", icon: "shield-checkmark" },
  { name: "Archon", perStar: 6, stars: 5, color: "#818CF8", icon: "flash" },
  { name: "Legend", perStar: 9, stars: 5, color: "#C084FC", icon: "ribbon" },
  { name: "Ancient", perStar: 13, stars: 5, color: "#FBBF24", icon: "planet" },
  { name: "Divine", perStar: 18, stars: 5, color: "#FB7185", icon: "diamond" },
  { name: "Immortal", perStar: 0, stars: 0, color: "#F97316", icon: "trophy" },
];

// Compute start/end day of each rank
let cursor = 1;

const RANKS = RANK_DEFS.map((d) => {
  const start = cursor;
  const end = d.stars ? start + d.stars * d.perStar : Infinity;
  cursor = end;
  return { ...d, start, end };
});

const UNRANKED_COLOR = "#4B4F5A";

type RankInfo = {
  rankIndex: number;
  star: number;
  label: string;
  color: string;
  icon: IconName;
  hint: string | null;
};

const getRankInfo = (streak: number): RankInfo => {
  if (!Number.isFinite(streak) || streak < 1) {
    return {
      rankIndex: -1,
      star: 0,
      label: "Unranked",
      color: UNRANKED_COLOR,
      icon: "remove-circle-outline",
      hint: "Start a streak to reach Herald 1",
    };
  }

  const rankIndex = RANKS.findIndex(
    (r) => streak >= r.start && streak < r.end
  );

  // Safety check if no rank matches
  if (rankIndex === -1) {
    return {
      rankIndex: -1,
      star: 0,
      label: "Unranked",
      color: UNRANKED_COLOR,
      icon: "remove-circle-outline",
      hint: "Start a streak to reach Herald 1",
    };
  }

  const rank = RANKS[rankIndex];

  // Immortal: no stars, no next rank
  if (!rank.stars) {
    return {
      rankIndex,
      star: 0,
      label: rank.name,
      color: rank.color,
      icon: rank.icon,
      hint: "You've reached the top rank!",
    };
  }

  const star = Math.floor((streak - rank.start) / rank.perStar) + 1;
  const nextAt = rank.start + star * rank.perStar;
  const nextRank = RANKS[rankIndex + 1];

  const nextLabel =
    star < rank.stars
      ? `${rank.name} ${star + 1}`
      : nextRank.stars
        ? `${nextRank.name} 1`
        : nextRank.name;

  const daysLeft = nextAt - streak;

  return {
    rankIndex,
    star,
    label: `${rank.name} ${star}`,
    color: rank.color,
    icon: rank.icon,
    hint: `${daysLeft} ${daysLeft === 1 ? "day" : "days"} to ${nextLabel}`,
  };
};

const getRangeText = (r: (typeof RANKS)[number]) =>
  r.end === Infinity ? `Day ${r.start}+` : `Day ${r.start} – ${r.end - 1}`;

/* ---------------- Screen ---------------- */

export default function Profile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rankModalVisible, setRankModalVisible] = useState(false);
  const [streakVal, setStreakVal] = useState<string>('0');

  // Always use a number for streak calculations
  const streak = Number(streakVal);
  const rankInfo = getRankInfo(streak);

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const userId = await AsyncStorage.getItem("userId");
        const storedStreak = await AsyncStorage.getItem("streak");

        // Convert AsyncStorage string to number
        const streakCount = storedStreak || '0';

        if (!cancelled) {
          setStreakVal(streakCount);
        }

        // console.log("Streak:", streakVal);

        if (!userId) {
          throw new Error("No user found. Please log in again.");
        }

        const res = await fetch(
          `${get_profile_url}userId=${encodeURIComponent(userId)}`
        );

        const json: ProfileResponse = await res.json();

        if (!res.ok || json.status_code !== 200 || !json.data?.length) {
          throw new Error(json.message || "Failed to load profile");
        }

        if (!cancelled) {
          setProfile(json.data[0]);
        }
      } catch (e: unknown) {
        console.error("Failed to fetch profile", e);

        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const renderStatus = (
    label: string,
    value: boolean,
    icon: IconName
  ) => {
    const color = value ? "#34D399" : "#FB7185";
    const tint = value
      ? "rgba(52,211,153,0.12)"
      : "rgba(251,113,133,0.12)";

    return (
      <View style={styles.row}>
        <View style={[styles.rowIcon, { backgroundColor: tint }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>

        <Text style={styles.rowLabel}>{label}</Text>

        <View style={[styles.badge, { backgroundColor: tint }]}>
          <Text style={[styles.badgeText, { color }]}>
            {value ? "Yes" : "No"}
          </Text>
        </View>
      </View>
    );
  };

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

          <Text style={styles.title}>Profile</Text>

          <View style={styles.backBtn} />
        </View>

        {loading && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#818CF8" />
          </View>
        )}

        {!loading && error && (
          <View style={styles.center}>
            <Ionicons
              name="alert-circle-outline"
              size={40}
              color="#FB7185"
            />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {!loading && profile && (
          <>
            {/* Avatar */}
            <View style={styles.avatarSection}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {profile.email.charAt(0).toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Streak */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setRankModalVisible(true)}
              accessibilityLabel="View streak ranks"
            >
              <View
                style={[
                  styles.streakCard,
                  streak > 0 && {
                    borderColor: `${rankInfo.color}40`,
                  },
                ]}
              >
                <View
                  style={[
                    styles.streakIconWrap,
                    { backgroundColor: `${rankInfo.color}1F` },
                  ]}
                >
                  <Ionicons
                    name={streak > 0 ? "flame" : "flame-outline"}
                    size={28}
                    color={streak > 0 ? "#FBBF24" : UNRANKED_COLOR}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.streakLabel}>
                    Current streak
                  </Text>

                  <Text style={styles.streakValue}>
                    {streak}{" "}
                    <Text style={styles.streakUnit}>
                      {streak === 1 ? "day" : "days"}
                    </Text>
                  </Text>

                  <View style={styles.rankPill}>
                    <Ionicons
                      name={rankInfo.icon}
                      size={13}
                      color={rankInfo.color}
                    />

                    <Text
                      style={[
                        styles.rankPillText,
                        { color: rankInfo.color },
                      ]}
                    >
                      {rankInfo.label}
                    </Text>
                  </View>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color="#4B4F5A"
                />
              </View>
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>
              ACCOUNT DETAILS
            </Text>

            <View style={styles.card}>
              <View style={styles.row}>
                <View
                  style={[
                    styles.rowIcon,
                    {
                      backgroundColor: "rgba(129,140,248,0.12)",
                    },
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={20}
                    color="#818CF8"
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.rowLabel}>Email</Text>
                  <Text style={styles.rowValue}>
                    {profile.email}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              {renderStatus(
                "Active",
                profile.is_active,
                "checkmark-circle-outline"
              )}

              <View style={styles.divider} />

              {renderStatus(
                "Verified",
                profile.is_verified,
                "shield-checkmark-outline"
              )}
            </View>
          </>
        )}
      </View>

      {/* Rank modal */}
      <Modal
        visible={rankModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setRankModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          {/* Tap outside to close */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setRankModalVisible(false)}
          />

          <SafeAreaView edges={["bottom"]} style={styles.sheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetTitle}>
                  Streak ranks
                </Text>

                <Text style={styles.sheetSubtitle}>
                  {streak} {streak === 1 ? "day" : "days"} ·{" "}
                  {rankInfo.label}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.closeBtn}
                activeOpacity={0.8}
                onPress={() => setRankModalVisible(false)}
                accessibilityLabel="Close"
              >
                <Ionicons name="close" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            {rankInfo.hint && (
              <View
                style={[
                  styles.hintBox,
                  {
                    borderColor: `${rankInfo.color}40`,
                    backgroundColor: `${rankInfo.color}14`,
                  },
                ]}
              >
                <Ionicons
                  name="trending-up"
                  size={16}
                  color={rankInfo.color}
                />

                <Text
                  style={[
                    styles.hintText,
                    { color: rankInfo.color },
                  ]}
                >
                  {rankInfo.hint}
                </Text>
              </View>
            )}

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingBottom: 16,
                gap: 10,
              }}
            >
              {RANKS.map((rank, i) => {
                const status =
                  i < rankInfo.rankIndex
                    ? "earned"
                    : i === rankInfo.rankIndex
                      ? "current"
                      : "locked";

                const locked = status === "locked";
                const color = locked
                  ? UNRANKED_COLOR
                  : rank.color;

                return (
                  <View
                    key={rank.name}
                    style={[
                      styles.rankRow,
                      status === "current" && {
                        borderColor: rank.color,
                        backgroundColor: `${rank.color}12`,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.rankIconWrap,
                        { backgroundColor: `${color}1F` },
                      ]}
                    >
                      <Ionicons
                        name={rank.icon}
                        size={26}
                        color={color}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.rankNameRow}>
                        <Text
                          style={[
                            styles.rankName,
                            locked && { color: "#7C8593" },
                          ]}
                        >
                          {rank.name}
                        </Text>

                        {status === "current" && (
                          <View
                            style={[
                              styles.currentTag,
                              {
                                backgroundColor: `${rank.color}26`,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.currentTagText,
                                { color: rank.color },
                              ]}
                            >
                              CURRENT
                            </Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.rankRange}>
                        {getRangeText(rank)}
                      </Text>

                      {rank.stars > 0 ? (
                        <View style={styles.starsRow}>
                          {Array.from({
                            length: rank.stars,
                          }).map((_, s) => {
                            const filled =
                              status === "earned" ||
                              (status === "current" &&
                                s < rankInfo.star);

                            return (
                              <Ionicons
                                key={s}
                                name={
                                  filled
                                    ? "star"
                                    : "star-outline"
                                }
                                size={15}
                                color={
                                  filled
                                    ? rank.color
                                    : "#3A3D47"
                                }
                              />
                            );
                          })}
                        </View>
                      ) : (
                        <Text style={styles.noStars}>
                          The top rank, no stars
                        </Text>
                      )}
                    </View>

                    <Ionicons
                      name={
                        status === "earned"
                          ? "checkmark-circle"
                          : status === "locked"
                            ? "lock-closed"
                            : "radio-button-on"
                      }
                      size={20}
                      color={
                        status === "earned"
                          ? "#34D399"
                          : status === "current"
                            ? rank.color
                            : "#3A3D47"
                      }
                    />
                  </View>
                );
              })}
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

/* ---------------- Styles ---------------- */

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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  errorText: {
    color: "#FB7185",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 28,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "rgba(129,140,248,0.12)",
    borderWidth: 1,
    borderColor: "rgba(129,140,248,0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "800",
    color: "#818CF8",
  },
  email: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },

  /* Streak card */
  streakCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 18,
    paddingHorizontal: 18,
    marginBottom: 28,
  },
  streakIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  streakLabel: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
    marginBottom: 2,
  },
  streakValue: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  streakUnit: {
    fontSize: 14,
    fontWeight: "600",
    color: "#7C8593",
  },
  rankPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  rankPillText: {
    fontSize: 13,
    fontWeight: "700",
  },

  /* Rank modal */
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  sheet: {
    maxHeight: "85%",
    backgroundColor: "#0F1116",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "#22242C",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#2A2D36",
    marginBottom: 16,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.3,
  },
  sheetSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
    marginTop: 3,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#15171D",
    borderWidth: 1,
    borderColor: "#22242C",
    alignItems: "center",
    justifyContent: "center",
  },
  hintBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  hintText: {
    fontSize: 13,
    fontWeight: "700",
  },
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  rankIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  rankNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rankName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
  },
  currentTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  currentTagText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  rankRange: {
    fontSize: 12,
    fontWeight: "500",
    color: "#7C8593",
    marginTop: 2,
    marginBottom: 6,
  },
  starsRow: {
    flexDirection: "row",
    gap: 3,
  },
  noStars: {
    fontSize: 12,
    fontWeight: "500",
    color: "#4B4F5A",
  },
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
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
  },
  rowValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
    marginTop: 2,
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
});
