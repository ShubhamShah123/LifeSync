import { useState } from "react";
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
import Svg, { Circle, G } from "react-native-svg";
import { router } from "expo-router";
import { get_transactions_url, get_summary_url } from "@/assets/constants/urls";

// -----------------------------------------------------------------------
// Transaction List — styled to match the Finance Tracker design system
// -----------------------------------------------------------------------
const accent = "#818CF8";
const tint = "rgba(129,140,248,0.12)";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type CategoryDisplayMeta = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  tint: string;
};

const CATEGORY_META: Record<string, CategoryDisplayMeta> = {
  travel: { label: "Travel", icon: "airplane-outline", accent: "#818CF8", tint: "rgba(129,140,248,0.12)" },
  groceries: { label: "Groceries", icon: "cart-outline", accent: "#34D399", tint: "rgba(52,211,153,0.12)" },
  "food out / drinks": { label: "Food Out / Drinks", icon: "restaurant-outline", accent: "#FBBF24", tint: "rgba(251,191,36,0.12)" },
  rent: { label: "Rent", icon: "home-outline", accent: "#FB7185", tint: "rgba(251,113,133,0.12)" },
  misc: { label: "Misc", icon: "ellipsis-horizontal-circle-outline", accent: "#7C8593", tint: "rgba(124,133,147,0.12)" },
};

const DEFAULT_META: CategoryDisplayMeta = {
  label: "Other",
  icon: "pricetag-outline",
  accent: "#7C8593",
  tint: "rgba(124,133,147,0.12)",
};

const PAYMENT_META: Record<string, { icon: keyof typeof Ionicons.glyphMap; color: string; tint: string }> = {
  cash: { icon: "cash-outline", color: "#34D399", tint: "rgba(52,211,153,0.12)" },
  card: { icon: "card-outline", color: "#818CF8", tint: "rgba(129,140,248,0.12)" },
};
const DEFAULT_PAYMENT_META = { icon: "wallet-outline" as const, color: "#7C8593", tint: "#1C1E26" };

const FIELD_LABELS: Record<string, string> = {
  how: "Mode",
  from_location: "From",
  to_location: "To",
  where: "Where",
  details: "Details",
};

const OMITTED_FIELDS = new Set(["date", "amount", "payment_method"]);

type Transaction = Record<string, string | number>;
type TransactionsByCategory = Record<string, Transaction[]>;

// ---- New: summary types, matching the /summary endpoint response ----
type SummaryCategory = { category: string; amount: number; percentage: number };
type SummaryPaymentMethod = { method: string; amount: number };
type SummaryData = {
  total: number;
  categories: SummaryCategory[];
  payment_methods: SummaryPaymentMethod[];
};

const formatCurrency = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default function TransactionList() {
  const [month, setMonth] = useState<string>(MONTHS[new Date().getMonth()]);
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [data, setData] = useState<TransactionsByCategory>({});

  // ---- New: which view is currently showing, + summary state ----
  const [viewMode, setViewMode] = useState<"transactions" | "summary">("transactions");
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);

  const handleSubmitSummary = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setViewMode("summary");
    try {
      const resp = await fetch(`${get_summary_url}?month=${encodeURIComponent(month)}`, {
        method: "GET",
      });
      const json = await resp.json();

      if (!resp.ok) {
        throw new Error(json?.status || "Failed to fetch summary.");
      }

      setSummaryData(json?.data || null);
    } catch (error) {
      console.log("ERROR fetching summary:", error);
      setErrorMessage("Couldn't load summary. Please try again.");
      setSummaryData(null);
    } finally {
      setIsLoading(false);
      setHasFetched(true);
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setViewMode("transactions");
    try {
      const resp = await fetch(`${get_transactions_url}?month=${encodeURIComponent(month)}`, {
        method: "GET",
      });
      const json = await resp.json();

      if (!resp.ok) {
        throw new Error(json?.status || "Failed to fetch transactions.");
      }

      setData(json?.data || {});
    } catch (error) {
      console.log("ERROR fetching transactions:", error);
      setErrorMessage("Couldn't load transactions. Please try again.");
      setData({});
    } finally {
      setIsLoading(false);
      setHasFetched(true);
    }
  };

  const categoryEntries = Object.entries(data);
  const grandTotal = categoryEntries.reduce(
    (sum, [, transactions]) =>
      sum + transactions.reduce((catSum, t) => catSum + (Number(t.amount) || 0), 0),
    0
  );
  const hasAnyTransactions = categoryEntries.some(([, transactions]) => transactions.length > 0);
  const hasSummary = !!summaryData && summaryData.categories.length > 0;

  const MonthPickerModal = () => (
    <Modal
      animationType="fade"
      transparent
      visible={isMonthPickerOpen}
      onRequestClose={() => setIsMonthPickerOpen(false)}
    >
      <TouchableOpacity
        style={styles.pickerBackdrop}
        activeOpacity={1}
        onPress={() => setIsMonthPickerOpen(false)}
      >
        <View style={styles.pickerSheet}>
          <Text style={styles.pickerTitle}>Select Month</Text>
          <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
            {MONTHS.map((m) => {
              const isSelected = m === month;
              return (
                <TouchableOpacity
                  key={m}
                  activeOpacity={0.8}
                  style={[styles.pickerRow, isSelected && styles.pickerRowSelected]}
                  onPress={() => {
                    setMonth(m);
                    setIsMonthPickerOpen(false);
                  }}
                >
                  <Text style={[styles.pickerRowText, isSelected && { color: accent }]}>
                    {m}
                  </Text>
                  {isSelected && <Ionicons name="checkmark" size={18} color={accent} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const LoadingSpinner = () => (
    <Modal animationType="fade" transparent visible={isLoading} onRequestClose={() => {}}>
      <View style={styles.spinnerModalBackground}>
        <View style={styles.spinnerContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    </Modal>
  );

  const renderTransactionRow = (transaction: Transaction, index: number) => {
    const date = transaction.date as string | undefined;
    const amount = Number(transaction.amount) || 0;
    const paymentMethod = transaction.payment_method as string | undefined;

    const extraEntries = Object.entries(transaction).filter(
      ([key, value]) => !OMITTED_FIELDS.has(key) && value !== undefined && value !== ""
    );

    return (
      <View key={index} style={styles.transactionRow}>
        <View style={styles.transactionTopRow}>
          <Text style={styles.transactionDate}>{date}</Text>
          <Text style={styles.transactionAmount}>{formatCurrency(amount)}</Text>
        </View>

        {extraEntries.length > 0 && (
          <Text style={styles.transactionSub}>
            {extraEntries
              .map(([key, value]) => `${FIELD_LABELS[key] || key}: ${value}`)
              .join("  |  ")}
          </Text>
        )}

        {paymentMethod && (() => {
          const pMeta = PAYMENT_META[paymentMethod.toLowerCase()] || DEFAULT_PAYMENT_META;
          return (
            <View style={[styles.paymentBadge, { backgroundColor: pMeta.tint }]}>
              <Ionicons name={pMeta.icon} size={12} color={pMeta.color} />
              <Text style={[styles.paymentBadgeText, { color: pMeta.color }]}>
                {paymentMethod}
              </Text>
            </View>
          );
        })()}
      </View>
    );
  };

  const renderCategorySection = (key: string, transactions: Transaction[]) => {
    if (transactions.length === 0) return null;

    const meta = CATEGORY_META[key.toLowerCase()] || DEFAULT_META;
    const categoryTotal = transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    return (
      <View key={key} style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderLeft}>
            <View style={[styles.sectionIconWrap, { backgroundColor: meta.tint }]}>
              <Ionicons name={meta.icon} size={16} color={meta.accent} />
            </View>
            <Text style={styles.sectionTitle}>{meta.label}</Text>
          </View>
          <Text style={styles.sectionTotal}>{formatCurrency(categoryTotal)}</Text>
        </View>

        <View style={styles.sectionDivider} />

        {transactions.map((t, i) => renderTransactionRow(t, i))}
      </View>
    );
  };

  // ---- New: horizontal bar chart, reused for categories + payment methods ----
  const renderBarChart = (
    title: string,
    items: { label: string; value: number; color: string }[]
  ) => {
    const max = Math.max(...items.map((i) => i.value), 1);
    return (
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={{ marginTop: 14, gap: 16 }}>
          {items.map((item) => (
            <View key={item.label}>
              <View style={styles.barLabelRow}>
                <Text style={styles.barLabel}>{item.label}</Text>
                <Text style={styles.barValue}>{formatCurrency(item.value)}</Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${(item.value / max) * 100}%`, backgroundColor: item.color },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  // ---- New: donut chart for category percentages, with a legend ----
  const renderCategoryDonut = (categories: SummaryCategory[]) => {
    const size = 168;
    const strokeWidth = 26;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return (
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Spending by Category</Text>
        <View style={styles.donutRow}>
          <Svg width={size} height={size}>
            <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
              {/* track */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke="#22242C"
                strokeWidth={strokeWidth}
                fill="transparent"
              />
              {categories.map((c) => {
                const meta = CATEGORY_META[c.category.toLowerCase()] || DEFAULT_META;
                const dash = (c.percentage / 100) * circumference;
                const strokeDasharray = `${dash} ${circumference - dash}`;
                const strokeDashoffset = -cumulative;
                cumulative += dash;
                return (
                  <Circle
                    key={c.category}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke={meta.accent}
                    strokeWidth={strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="butt"
                    fill="transparent"
                  />
                );
              })}
            </G>
          </Svg>

          <View style={styles.donutLegend}>
            {categories.map((c) => {
              const meta = CATEGORY_META[c.category.toLowerCase()] || DEFAULT_META;
              return (
                <View key={c.category} style={styles.legendRow}>
                  <View style={[styles.legendDot, { backgroundColor: meta.accent }]} />
                  <Text style={styles.legendLabel} numberOfLines={1}>
                    {meta.label}
                  </Text>
                  <Text style={styles.legendPct}>{c.percentage.toFixed(1)}%</Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const renderSummaryView = () => {
    if (!summaryData) return null;

    const categoryItems = summaryData.categories.map((c) => {
      const meta = CATEGORY_META[c.category.toLowerCase()] || DEFAULT_META;
      return { label: meta.label, value: c.amount, color: meta.accent };
    });

    const paymentItems = summaryData.payment_methods.map((p) => {
      const meta = PAYMENT_META[p.method.toLowerCase()] || DEFAULT_PAYMENT_META;
      return { label: p.method, value: p.amount, color: meta.color };
    });

    return (
      <>
        <View style={styles.grandTotalCard}>
          <Text style={styles.grandTotalLabel}>Total for {month}</Text>
          <Text style={styles.grandTotalAmount}>{formatCurrency(summaryData.total)}</Text>
        </View>

        {renderCategoryDonut(summaryData.categories)}
        {renderBarChart("Spending by Category", categoryItems)}
        {renderBarChart("Spending by Payment Method", paymentItems)}
      </>
    );
  };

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
            <Ionicons name="chevron-back" size={20} color={accent} />
          </TouchableOpacity>
          <Text style={styles.title}>Transactions</Text>
          <View style={{ width: 36 }} />
        </View>
        <Text style={styles.subtitle}>View expenses by month</Text>

        {/* Month dropdown */}
        <Text style={styles.fieldLabel}>Month</Text>
        <TouchableOpacity
          style={styles.dropdown}
          activeOpacity={0.8}
          onPress={() => setIsMonthPickerOpen(true)}
        >
          <View style={[styles.dropdownIconWrap, { backgroundColor: tint }]}>
            <Ionicons name="calendar-outline" size={18} color={accent} />
          </View>
          <Text style={styles.dropdownText}>{month}</Text>
          <Ionicons name="chevron-down" size={18} color="#7C8593" />
        </TouchableOpacity>

        {/* Submit */}
        <TouchableOpacity activeOpacity={0.85} onPress={handleSubmit} style={styles.submitButton}>
          <Text style={styles.submitButtonText}>Get Transactions</Text>
          <Ionicons name="search" size={18} color="#0B0C10" />
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.85} onPress={handleSubmitSummary} style={styles.submitButton}>
          <Text style={styles.submitButtonText}>Get Summary</Text>
          <Ionicons name="search" size={18} color="#0B0C10" />
        </TouchableOpacity>

        {/* Results */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {errorMessage && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={18} color="#FB7185" />
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          )}

          {!errorMessage && viewMode === "transactions" && hasFetched && !hasAnyTransactions && (
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={36} color="#4B4E58" />
              <Text style={styles.emptyStateTitle}>No transactions found</Text>
              <Text style={styles.emptyStateSubtitle}>
                There's no expense data for {month} yet.
              </Text>
            </View>
          )}

          {!errorMessage && viewMode === "transactions" && hasAnyTransactions && (
            <>
              <View style={styles.grandTotalCard}>
                <Text style={styles.grandTotalLabel}>Total for {month}</Text>
                <Text style={styles.grandTotalAmount}>{formatCurrency(grandTotal)}</Text>
              </View>

              {categoryEntries.map(([key, transactions]) =>
                renderCategorySection(key, transactions)
              )}
            </>
          )}

          {!errorMessage && viewMode === "summary" && hasFetched && !hasSummary && (
            <View style={styles.emptyState}>
              <Ionicons name="pie-chart-outline" size={36} color="#4B4E58" />
              <Text style={styles.emptyStateTitle}>No summary available</Text>
              <Text style={styles.emptyStateSubtitle}>
                There's no expense data for {month} yet.
              </Text>
            </View>
          )}

          {!errorMessage && viewMode === "summary" && hasSummary && renderSummaryView()}

          {!hasFetched && !errorMessage && (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={36} color="#4B4E58" />
              <Text style={styles.emptyStateTitle}>Pick a month to get started</Text>
              <Text style={styles.emptyStateSubtitle}>
                Select a month above and tap "Get Transactions" or "Get Summary".
              </Text>
            </View>
          )}
        </ScrollView>
      </View>

      <MonthPickerModal />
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
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tint,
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
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#7C8593",
    marginBottom: 8,
    marginTop: 4,
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  dropdownIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  dropdownText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: "#fff",
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accent,
    borderRadius: 16,
    paddingVertical: 16,
    marginBottom: 8,
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0B0C10",
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 24,
  },
  grandTotalCard: {
    backgroundColor: tint,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(129,140,248,0.3)",
    paddingVertical: 16,
    paddingHorizontal: 18,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#C7CBF5",
  },
  grandTotalAmount: {
    fontSize: 20,
    fontWeight: "800",
    color: "#fff",
  },
  sectionCard: {
    backgroundColor: "#15171D",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#22242C",
    padding: 16,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#fff",
  },
  sectionTotal: {
    fontSize: 15,
    fontWeight: "800",
    color: accent,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: "#22242C",
    marginVertical: 12,
  },
  transactionRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#1C1E26",
  },
  transactionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 13,
    fontWeight: "700",
    color: "#fff",
  },
  transactionAmount: {
    fontSize: 15,
    fontWeight: "800",
    color: "#fff",
  },
  transactionSub: {
    fontSize: 13,
    fontWeight: "500",
    color: "#9BA1AC",
    marginBottom: 6,
  },
  paymentBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
    gap: 4,
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  // ---- New: bar chart rows ----
  barLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  barLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#fff",
  },
  barValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9BA1AC",
  },
  barTrack: {
    height: 10,
    borderRadius: 6,
    backgroundColor: "#22242C",
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 6,
  },
  // ---- New: donut chart + legend ----
  donutRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 18,
  },
  donutLegend: {
    flex: 1,
    gap: 10,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
  },
  legendPct: {
    fontSize: 13,
    fontWeight: "800",
    color: "#9BA1AC",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyStateTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#fff",
    marginTop: 12,
    marginBottom: 4,
  },
  emptyStateSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
    textAlign: "center",
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(251,113,133,0.1)",
    borderWidth: 1,
    borderColor: "rgba(251,113,133,0.3)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#FB7185",
  },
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
  spinnerModalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  spinnerContainer: {
    backgroundColor: "rgba(0,0,0,0.8)",
    borderRadius: 10,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#fff",
  },
  loadingText: {
    color: "#fff",
    marginTop: 10,
    fontSize: 16,
    fontWeight: "600",
  },
});