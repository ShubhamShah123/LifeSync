import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Modal,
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
import { signup_url } from "@/assets/constants/urls";

export default function Signup() {
  // ----------------------- USE STATES ---------------------------------
  // Form data use state
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // Show/hide password use states
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Response Modal Use State
  const [responseModal, setResponseModal] = useState({
    visible: false,
    message: "",
  });
  // Tracks whether the last server response was a success,
  // so the modal's Close button knows whether to navigate away
  const [isSuccess, setIsSuccess] = useState(false);
  // Loading use state
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        router.back();
        return true;
      },
    );
    return () => backHandler.remove();
  }, []);

  // ------------------------ FUNCTIONS ----------------------------------
  // Function: Sign up user
  const signupUser = async () => {
    if (form.password !== form.confirmPassword) {
      setIsSuccess(false);
      setResponseModal({
        visible: true,
        message: "Passwords do not match.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const request = await fetch(signup_url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
        }),
      });

      const resp = await request.json();
      setIsLoading(false);

      if (request.ok) {
        setIsSuccess(true);
        setResponseModal({
          visible: true,
          message: resp.status || resp.message || "Account created successfully.",
        });
      } else {
        setIsSuccess(false);
        setResponseModal({
          visible: true,
          message: resp.status || resp.message || resp.detail || "Signup failed.",
        });
      }
    } catch (error) {
      setIsLoading(false);
      setIsSuccess(false);
      setResponseModal({
        visible: true,
        message: "Something went wrong. Please try again.",
      });
    }
  };

  // Function: Go back to login
  const goToLogin = () => {
    router.replace("/");
  };

  // Response Modal:
  const ResponseModal = () => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={responseModal.visible}
      onRequestClose={() => {
        setResponseModal({ ...responseModal, visible: false });
        if (isSuccess) {
          router.replace("/");
        }
      }}
    >
      <View style={styles.modalBackground}>
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>Server Response</Text>
          <View style={styles.responseContainer}>
            <Text style={styles.messageLabel}>Message:</Text>
            <Text style={styles.messageValue}>{responseModal.message}</Text>
          </View>
          <TouchableOpacity
            style={styles.modalCloseButton}
            onPress={() => {
              setResponseModal({ ...responseModal, visible: false });
              if (isSuccess) {
                router.replace("/");
              }
            }}
          >
            <Text style={styles.modalCloseButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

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
          <Text style={styles.loadingText}>Creating account...</Text>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0E0F13" }}>
      <StatusBar barStyle="light-content" />
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logoDot} />
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Sign up to get started</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.input}>
            <Text style={styles.inputLabel}>Name</Text>
            <TextInput
              autoCorrect={false}
              style={styles.inputControl}
              value={form.name}
              placeholder="John Doe"
              placeholderTextColor="#62728b"
              onChangeText={(name) => setForm({ ...form, name })}
            />
          </View>

          <View style={styles.input}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              autoCorrect={false}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.inputControl}
              value={form.email}
              placeholder="john@example.com"
              placeholderTextColor="#62728b"
              onChangeText={(email) => setForm({ ...form, email })}
            />
          </View>

          <View style={styles.input}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                secureTextEntry={!showPassword}
                style={styles.passwordInput}
                value={form.password}
                placeholder="**********"
                placeholderTextColor="#62728b"
                onChangeText={(password) => setForm({ ...form, password })}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showPassword ? "eye-off" : "eye"}
                  size={20}
                  color="#929292"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.input}>
            <Text style={styles.inputLabel}>Confirm Password</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                secureTextEntry={!showConfirmPassword}
                style={styles.passwordInput}
                value={form.confirmPassword}
                placeholder="**********"
                placeholderTextColor="#62728b"
                onChangeText={(confirmPassword) =>
                  setForm({ ...form, confirmPassword })
                }
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-off" : "eye"}
                  size={20}
                  color="#929292"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.formAction}>
            <TouchableOpacity onPress={() => signupUser()}>
              <View style={styles.btn}>
                <Text style={styles.btnText}>Sign Up</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.formAction}>
            <TouchableOpacity onPress={() => goToLogin()}>
              <View style={styles.btnSecondary}>
                <Text style={styles.btnSecondaryText}>
                  Already have an account? Sign In
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <ResponseModal />
      <LoadingSpinner />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    flex: 1,
    marginTop: 50,
  },
  header: {
    marginVertical: 36,
    alignItems: "center",
  },
  logoDot: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#6366F1",
    marginBottom: 24,
    shadowColor: "#6366F1",
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  title: {
    fontSize: 27,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 6,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 15,
    fontWeight: "500",
    color: "#929292",
    textAlign: "center",
  },
  input: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 17,
    fontWeight: "400",
    marginBottom: 10,
    color: "#FFF",
  },
  inputControl: {
    backgroundColor: "rgba(255,255,255,0.05)",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
    borderWidth: 1,
    borderColor: "#2A2D35",
  },
  passwordWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2D35",
    paddingRight: 16,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
  eyeButton: {
    paddingLeft: 8,
  },
  form: {
    marginBottom: 24,
    flex: 1,
  },
  formAction: {
    marginVertical: 12,
  },
  btn: {
    backgroundColor: "#6366F1",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    shadowColor: "#6366F1",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  btnText: {
    fontSize: 17,
    fontWeight: "700",
    color: "#fff",
  },
  btnSecondary: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2D35",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  btnSecondaryText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#2A2D35",
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: "#929292",
  },
  // Response Modal
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 1)",
    borderWidth: 1,
    borderColor: "white",
    borderRadius: 5,
    height: "20%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 20,
    color: "white",
  },
  responseContainer: {
    flexDirection: "row",
    marginBottom: 15,
    width: "100%",
    paddingHorizontal: 10,
  },
  messageLabel: {
    color: "#FFA500",
    fontSize: 16,
    fontWeight: "bold",
    marginRight: 10,
    width: 70,
  },
  messageValue: {
    color: "white",
    fontSize: 16,
    flex: 1,
  },
  modalCloseButton: {
    borderColor: "#FFF",
    borderWidth: 1,
    padding: 10,
    borderRadius: 5,
    marginTop: 10,
    marginBottom: 10,
  },
  modalCloseButtonText: {
    color: "white",
    fontWeight: "bold",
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