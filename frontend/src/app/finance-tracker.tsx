import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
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
import { router } from "expo-router";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { add_expense_url } from "@/assets/constants/urls";

// -----------------------------------------------------------------------
// Finance Tracker — styled to match the Workout Tracker design system
// -----------------------------------------------------------------------
const accent = "#818CF8";
const tint = "rgba(129,140,248,0.12)";

const CATEGORIES = [
  "Travel",
  "Groceries",
  "Food Out / Drinks",
  "Rent",
  "Misc",
] as const;
type Category = (typeof CATEGORIES)[number];

const PAYMENT_METHODS = ["Cash", "Card"];

const categoryMeta: Record<Category, { icon: keyof typeof Ionicons.glyphMap; accent: string; tint: string }> = {
  Travel: { icon: "airplane-outline", accent: "#818CF8", tint: "rgba(129,140,248,0.12)" },
  Groceries: { icon: "cart-outline", accent: "#34D399", tint: "rgba(52,211,153,0.12)" },
  "Food Out / Drinks": { icon: "restaurant-outline", accent: "#FBBF24", tint: "rgba(251,191,36,0.12)" },
  Rent: { icon: "home-outline", accent: "#FB7185", tint: "rgba(251,113,133,0.12)" },
  Misc: { icon: "ellipsis-horizontal-circle-outline", accent: "#7C8593", tint: "rgba(124,133,147,0.12)" },
};

// Fields required per category, matching the Python `values` builder
const categoryFields: Record<Category, string[]> = {
  Travel: ["how", "from_location", "to_location"],
  Groceries: ["where"],
  "Food Out / Drinks": ["where"],
  Rent: [],
  Misc: ["details"],
};

const fieldLabels: Record<string, { label: string; placeholder: string; multiline?: boolean }> = {
  how: { label: "Mode of Travel", placeholder: "e.g. Flight, Train, Cab" },
  from_location: { label: "From", placeholder: "e.g. Dallas" },
  to_location: { label: "To", placeholder: "e.g. Austin" },
  where: { label: "Where", placeholder: "e.g. Walmart, Costco" },
  details: { label: "Details", placeholder: "What was this expense for?", multiline: true },
};

const formatDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });

// Adjust this to match whatever format your backend expects.
// Currently: "2026-09-13"
const toApiDateString = (d: Date) => {
  // console.log("[+]toApiDateString function call.")
  // console.log("[+]Before: ", d)
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export default function FinanceTracker() {
  const [category, setCategory] = useState<Category>("Travel");
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);
  const [isPaymentPickerOpen, setIsPaymentPickerOpen] = useState(false);

  const [dateObj, setDateObj] = useState(new Date());
  const [tempDateObj, setTempDateObj] = useState(new Date()); // used while iOS sheet is open
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [extraFields, setExtraFields] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const [isResultOpen, setIsResultOpen] = useState(false);
  const [resultStatus, setResultStatus] = useState<"success" | "error">("success");

  const [isLoading, setIsLoading] = useState(false);

  const meta = categoryMeta[category];
  const activeFields = categoryFields[category];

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

  const updateExtraField = (key: string, value: string) => {
    setExtraFields((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: false }));
  };

  const resetForm = () => {
    setDateObj(new Date());
    setAmount("");
    setPaymentMethod("");
    setExtraFields({});
    setErrors({});
  };

  const handleCategoryChange = (next: Category) => {
    setCategory(next);
    setExtraFields({});
    setErrors({});
    setIsCategoryPickerOpen(false);
  };

  const openDatePicker = () => {
    setTempDateObj(dateObj);
    setIsDatePickerOpen(true);
  };

  // Android fires this once per interaction and closes itself.
  // iOS keeps the spinner open, so we stage changes in tempDateObj
  // and commit them with the "Done" button in the sheet.
  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setIsDatePickerOpen(false);
      if (event.type === "set" && selectedDate) {
        setDateObj(selectedDate);
        if (errors.date) setErrors((prev) => ({ ...prev, date: false }));
      }
      return;
    }
    // iOS
    if (selectedDate) setTempDateObj(selectedDate);
  };

  const confirmIosDate = () => {
    setDateObj(tempDateObj);
    if (errors.date) setErrors((prev) => ({ ...prev, date: false }));
    setIsDatePickerOpen(false);
  };

  const validate = () => {
    const nextErrors: Record<string, boolean> = {};
    if (!amount.trim() || isNaN(Number(amount))) nextErrors.amount = true;
    if (!paymentMethod.trim()) nextErrors.payment_method = true;
    activeFields.forEach((field) => {
      if (!extraFields[field]?.trim()) nextErrors[field] = true;
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    // Build the payload to match the shape of the Python `expense` object
    const payload: Record<string, string> = {
      category,
      date: toApiDateString(dateObj),
      amount,
      ...extraFields,
      payment_method: paymentMethod,
    };

    try {
      setIsLoading(true);
      console.log("Expense submitted:", payload);
      const resp = await fetch(add_expense_url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      setIsLoading(false);
      setResultStatus("success");
      resetForm();
    } catch (error) {
      console.log("ERROR submitting expense:", error);
      setIsLoading(false);
      setResultStatus("error");
    } finally {
      setIsResultOpen(true);
    }
  };

  const getReport = async () => {
    console.log("Get Transactions clicked!")
    router.push('/transaction-list')
  }

  const CategoryPickerModal = () => (
    <Modal
      animationType="fade"
      transparent
      visible={isCategoryPickerOpen}
      onRequestClose={() => setIsCategoryPickerOpen(false)}
    >
      <TouchableOpacity
        style={styles.pickerBackdrop}
        activeOpacity={1}
        onPress={() => setIsCategoryPickerOpen(false)}
      >
        <View style={styles.pickerSheet}>
          <Text style={styles.pickerTitle}>Select Category</Text>
          <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
            {CATEGORIES.map((cat) => {
              const isSelected = cat === category;
              const catMeta = categoryMeta[cat];
              return (
                <TouchableOpacity
                  key={cat}
                  activeOpacity={0.8}
                  style={[styles.pickerRow, isSelected && styles.pickerRowSelected]}
                  onPress={() => handleCategoryChange(cat)}
                >
                  <View style={styles.pickerRowLeft}>
                    <View style={[styles.pickerIconWrap, { backgroundColor: catMeta.tint }]}>
                      <Ionicons name={catMeta.icon} size={16} color={catMeta.accent} />
                    </View>
                    <Text
                      style={[styles.pickerRowText, isSelected && { color: accent }]}
                    >
                      {cat}
                    </Text>
                  </View>
                  {isSelected && <Ionicons name="checkmark" size={18} color={accent} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const PaymentPickerModal = () => (
    <Modal
      animationType="fade"
      transparent
      visible={isPaymentPickerOpen}
      onRequestClose={() => setIsPaymentPickerOpen(false)}
    >
      <TouchableOpacity
        style={styles.pickerBackdrop}
        activeOpacity={1}
        onPress={() => setIsPaymentPickerOpen(false)}
      >
        <View style={styles.pickerSheet}>
          <Text style={styles.pickerTitle}>Payment Method</Text>
          <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
            {PAYMENT_METHODS.map((method) => {
              const isSelected = method === paymentMethod;
              return (
                <TouchableOpacity
                  key={method}
                  activeOpacity={0.8}
                  style={[styles.pickerRow, isSelected && styles.pickerRowSelected]}
                  onPress={() => {
                    setPaymentMethod(method);
                    setErrors((prev) => ({ ...prev, payment_method: false }));
                    setIsPaymentPickerOpen(false);
                  }}
                >
                  <Text style={[styles.pickerRowText, isSelected && { color: accent }]}>
                    {method}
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

  // iOS: shown inside our own bottom sheet, staged with a Done button.
  // Android: the native dialog is triggered directly (no wrapping Modal needed),
  // but we still render it conditionally here for simplicity.
  const DatePickerModal = () => {
    if (Platform.OS === "android") {
      return isDatePickerOpen ? (
        <DateTimePicker
          value={dateObj}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      ) : null;
    }

    // iOS bottom sheet
    return (
      <Modal
        animationType="fade"
        transparent
        visible={isDatePickerOpen}
        onRequestClose={() => setIsDatePickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.pickerBackdrop}
          activeOpacity={1}
          onPress={() => setIsDatePickerOpen(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.pickerSheet}>
            <View style={styles.datePickerHeader}>
              <Text style={styles.pickerTitle}>Select Date</Text>
              <TouchableOpacity onPress={confirmIosDate} activeOpacity={0.7}>
                <Text style={styles.datePickerDoneText}>Done</Text>
              </TouchableOpacity>
            </View>
            <DateTimePicker
              value={tempDateObj}
              mode="date"
              display="spinner"
              onChange={handleDateChange}
              textColor="#fff"
              style={{ alignSelf: "center" }}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    );
  };

  const ResultModal = () => {
    const isSuccess = resultStatus === "success";
    return (
      <Modal
        animationType="fade"
        transparent
        visible={isResultOpen}
        onRequestClose={() => setIsResultOpen(false)}
      >
        <View style={styles.resultBackdrop}>
          <View style={styles.resultCard}>
            <View
              style={[
                styles.resultIconWrap,
                {
                  backgroundColor: isSuccess ? "rgba(52,211,153,0.12)" : "rgba(251,113,133,0.12)",
                },
              ]}
            >
              <Ionicons
                name={isSuccess ? "checkmark-circle" : "close-circle"}
                size={40}
                color={isSuccess ? "#34D399" : "#FB7185"}
              />
            </View>
            <Text style={styles.resultTitle}>
              {isSuccess ? "Expense Added" : "Submission Failed"}
            </Text>
            <Text style={styles.resultSubtitle}>
              {isSuccess
                ? "Your expense has been logged successfully."
                : "Something went wrong. Please try again."}
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.resultCloseButton}
              onPress={() => {
                setIsResultOpen(false);
                router.replace("/home");
              }}
            >
              <Text style={styles.resultCloseButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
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
          <Text style={styles.loadingText}>Processing...</Text>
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
          <Text style={styles.title}>Finance Tracker</Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={getReport}
            style={styles.reportButton}
          >
            <Ionicons name="document-text-outline" size={20} color={accent} />
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>Log a new expense</Text>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {/* Category dropdown */}
          <Text style={styles.fieldLabel}>Category</Text>
          <TouchableOpacity
            style={styles.dropdown}
            activeOpacity={0.8}
            onPress={() => setIsCategoryPickerOpen(true)}
          >
            <View style={[styles.dropdownIconWrap, { backgroundColor: meta.tint }]}>
              <Ionicons name={meta.icon} size={18} color={meta.accent} />
            </View>
            <Text style={styles.dropdownText}>{category}</Text>
            <Ionicons name="chevron-down" size={18} color="#7C8593" />
          </TouchableOpacity>

          {/* Date */}
          <Text style={styles.fieldLabel}>Date</Text>
          <TouchableOpacity
            style={[styles.inputWrap, errors.date && styles.inputWrapError]}
            activeOpacity={0.8}
            onPress={openDatePicker}
          >
            <Ionicons name="calendar-outline" size={16} color="#7C8593" style={styles.inputIcon} />
            <Text style={styles.input}>{formatDate(dateObj)}</Text>
            <Ionicons name="chevron-down" size={18} color="#7C8593" />
          </TouchableOpacity>

          {/* Amount */}
          <Text style={styles.fieldLabel}>Amount</Text>
          <View style={[styles.inputWrap, errors.amount && styles.inputWrapError]}>
            <Ionicons name="cash-outline" size={16} color="#7C8593" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor="#4B4E58"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={(val) => {
                setAmount(val);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: false }));
              }}
            />
          </View>

          {/* Category-specific fields */}
          {activeFields.map((field) => {
            const fieldMeta = fieldLabels[field];
            return (
              <View key={field}>
                <Text style={styles.fieldLabel}>{fieldMeta.label}</Text>
                <View
                  style={[
                    styles.inputWrap,
                    fieldMeta.multiline && styles.inputWrapMultiline,
                    errors[field] && styles.inputWrapError,
                  ]}
                >
                  <TextInput
                    style={[styles.input, fieldMeta.multiline && styles.inputMultiline]}
                    placeholder={fieldMeta.placeholder}
                    placeholderTextColor="#4B4E58"
                    value={extraFields[field] || ""}
                    onChangeText={(val) => updateExtraField(field, val)}
                    multiline={fieldMeta.multiline}
                    numberOfLines={fieldMeta.multiline ? 3 : 1}
                  />
                </View>
              </View>
            );
          })}

          {/* Payment method dropdown */}
          <Text style={styles.fieldLabel}>Payment Method</Text>
          <TouchableOpacity
            style={[styles.dropdown, errors.payment_method && styles.inputWrapError]}
            activeOpacity={0.8}
            onPress={() => setIsPaymentPickerOpen(true)}
          >
            <View style={[styles.dropdownIconWrap, { backgroundColor: tint }]}>
              <Ionicons name="card-outline" size={18} color={accent} />
            </View>
            <Text
              style={[
                styles.dropdownText,
                !paymentMethod && { color: "#4B4E58" },
              ]}
            >
              {paymentMethod || "Select payment method"}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#7C8593" />
          </TouchableOpacity>
        </ScrollView>

        {/* Submit */}
        <TouchableOpacity activeOpacity={0.85} onPress={handleSubmit} style={styles.submitButton}>
          <Text style={styles.submitButtonText}>Submit Expense</Text>
          <Ionicons name="checkmark-circle" size={18} color="#0B0C10" />
        </TouchableOpacity>
      </View>

      <CategoryPickerModal />
      <PaymentPickerModal />
      <DatePickerModal />
      <ResultModal />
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
    marginBottom: 4,
    justifyContent: "space-between",
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  reportButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tint,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#7C8593",
    marginBottom: 20,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#7C8593",
    marginBottom: 8,
    marginTop: 4,
  },
  // Dropdown (category / payment method)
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
  // Text inputs
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#15171D",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  inputWrapMultiline: {
    alignItems: "flex-start",
    paddingVertical: 10,
  },
  inputWrapError: {
    borderColor: "#FB7185",
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
    paddingVertical: 12,
  },
  inputMultiline: {
    paddingVertical: 0,
    textAlignVertical: "top",
    minHeight: 60,
  },
  // Submit button
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: accent,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 8,
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0B0C10",
  },
  // Picker modal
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
  pickerRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  pickerIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  pickerRowSelected: {
    backgroundColor: tint,
  },
  pickerRowText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
  // Date picker specific
  datePickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  datePickerDoneText: {
    fontSize: 15,
    fontWeight: "800",
    color: accent,
    marginBottom: 14,
  },
  // Result modal
  resultBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  resultCard: {
    width: "100%",
    backgroundColor: "#15171D",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#22242C",
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  resultIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 6,
  },
  resultSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: "#7C8593",
    textAlign: "center",
    marginBottom: 22,
  },
  resultCloseButton: {
    width: "100%",
    backgroundColor: accent,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  resultCloseButtonText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0B0C10",
  },
  // Loading Spinner Styles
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