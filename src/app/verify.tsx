import Kitty from "@/assets/icons/kitty.svg";
import { setPasswordRecoveryMode } from "@/auth";
import { TintedIcon } from "@/components/AuthKit";
import { showNotice } from "@/manageStore";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

const COLORS = {
  background: "#F7ECE9",
  pink: "#E86A8A",
  navy: "#243759",
  border: "#F3A3B5",
  inputBg: "#F3E6E3",
  white: "#FFFFFF",
};

type Go = (page: string, message?: string, params?: { email?: string }) => void;

function getApiBaseUrl(): string {
  const apiUrl =
    process.env.EXPO_PUBLIC_API_URL || "https://kawaii-mail-server.vercel.app";
  return apiUrl.replace(/\/$/, "");
}

export default function verify({
  go,
  email: emailProp,
}: {
  go?: Go;
  email?: string;
}) {
  const router = useRouter();
  const routeParams = useLocalSearchParams<{ email?: string }>();
  const email = (emailProp ?? routeParams.email ?? "dwyane.sido@example.com")
    .trim()
    .toLowerCase();

  const { width: SW, height: SH } = useWindowDimensions();

  const FW = Math.min(SW, SH * (390 / 844));
  const u = FW / 390;
  const styles = useMemo(() => createStyles(u), [u]);

  const [code, setCode] = useState("");
  const [seconds, setSeconds] = useState(50);
  const [errorMsg, setErrorMsg] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds]);

  const formattedTime = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  const navigate = (
    targetPage: string,
    path: Href,
    message?: string,
    params?: { email?: string },
  ) => {
    if (go) {
      go(targetPage, message, params);
    } else {
      if (message) showNotice(message, "auth");
      router.replace(path);
    }
  };

  const onVerifyCode = async () => {
    if (verifying) return;
    if (code.length !== 6) return setErrorMsg("Please enter the 6-digit code.");

    setErrorMsg("");
    setVerifying(true);
    setPasswordRecoveryMode(true);

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/pos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_recovery_code",
          payload: { email, code },
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        setPasswordRecoveryMode(false);
        setVerifying(false);
        setErrorMsg(body?.error || "Invalid verification code.");
        return;
      }

      setVerifying(false);
      navigate(
        "reset",
        { pathname: "/reset", params: { email } } as Href,
        undefined,
        { email },
      );
    } catch (err: any) {
      setPasswordRecoveryMode(false);
      setVerifying(false);
      setErrorMsg(err?.message || "Invalid verification code.");
    }
  };

  const onResend = async () => {
    if (seconds > 0 || resending) return;

    setErrorMsg("");
    setResending(true);

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/pos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_recovery_code",
          payload: { email },
        }),
      });

      const body = await res.json();
      setResending(false);

      if (!res.ok) {
        setErrorMsg(body?.error || "Failed to resend code.");
        return;
      }

      setCode("");
      setSeconds(50);
      showNotice("New verification code sent!", "auth");
    } catch (err: any) {
      setResending(false);
      setErrorMsg(err?.message || "Failed to resend code.");
    }
  };

  const bubble = (
    size: number,
    left: number,
    top?: number,
    bottom?: number,
    opacity = 0.28,
  ) => (
    <LinearGradient
      colors={[
        `rgba(255,255,255,${opacity})`,
        `rgba(255,255,255,${(opacity * 0.25).toFixed(3)})`,
      ]}
      start={{ x: 0.2, y: 0.1 }}
      end={{ x: 0.8, y: 0.9 }}
      pointerEvents="none"
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: size / 2,
        left,
        ...(top !== undefined ? { top } : {}),
        ...(bottom !== undefined ? { bottom } : {}),
      }}
    />
  );

  const backLeft = Math.max(24 * u, (SW - FW) / 2 + 24 * u);

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.phone}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "space-between",
          }}
        >
          {/* header */}
          <View style={styles.header}>
            {bubble(152 * u, 102 * u, -8 * u, undefined, 0.28)}
            {bubble(98 * u, 224 * u, 92 * u, undefined, 0.28)}
            {bubble(34 * u, 272 * u, 52 * u, undefined, 0.26)}

            <TouchableOpacity
              style={[styles.backBtn, { left: backLeft }]}
              onPress={() => navigate("recover", "/recover")}
              activeOpacity={0.8}
            >
              <Ionicons name="arrow-back" size={18 * u} color={COLORS.navy} />
            </TouchableOpacity>
          </View>

          {/* center content */}
          <View style={[styles.content, { maxWidth: FW }]}>
            <View style={styles.logo}>
              <TintedIcon
                Icon={Kitty}
                width={66 * u}
                height={62 * u}
                color={COLORS.navy}
              />
            </View>

            <Text style={styles.title}>Verify Code</Text>
            <Text style={styles.subtitle}>
              {"Please enter the code that was sent\nto "}
              <Text style={styles.linkText}>{email}</Text>
            </Text>

            <View style={styles.otpWrap}>
              <View style={styles.otpRow} pointerEvents="none">
                {Array.from({ length: 6 }).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.otpBox,
                      code.length === i && styles.otpBoxActive,
                    ]}
                  >
                    <Text style={styles.otpDigit}>{code[i] || ""}</Text>
                  </View>
                ))}
              </View>
              <TextInput
                value={code}
                onChangeText={(t) => {
                  setCode(t.replace(/[^0-9]/g, "").slice(0, 6));
                  setErrorMsg("");
                }}
                keyboardType="number-pad"
                maxLength={6}
                caretHidden
                editable={!verifying}
                style={styles.hiddenOtp}
              />
            </View>

            <View style={styles.form}>
              {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

              <TouchableOpacity
                style={[styles.btn, verifying && { opacity: 0.75 }]}
                onPress={onVerifyCode}
                disabled={verifying}
                activeOpacity={0.85}
              >
                {verifying ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <Text style={styles.btnText}>Verify Code</Text>
                )}
              </TouchableOpacity>

              <Text style={styles.timer}>{formattedTime}</Text>

              <TouchableOpacity
                onPress={onResend}
                disabled={seconds > 0 || resending}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.resend,
                    (seconds > 0 || resending) && { opacity: 0.45 },
                  ]}
                >
                  {resending ? "Sending..." : "Resend Code"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* footer */}
          <View style={styles.bottom}>
            {bubble(104 * u, 42 * u, undefined, 10 * u, 0.28)}
            {bubble(216 * u, 196 * u, undefined, -96 * u, 0.28)}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (u: number) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      width: "100%",
      backgroundColor: COLORS.background,
    },
    phone: {
      flex: 1,
      width: "100%",
      backgroundColor: COLORS.background,
    },
    header: {
      width: "100%",
      height: 210 * u,
      backgroundColor: COLORS.pink,
      borderBottomLeftRadius: 24 * u,
      borderBottomRightRadius: 24 * u,
      overflow: "hidden",
      position: "relative",
    },
    backBtn: {
      position: "absolute",
      top: 64 * u,
      width: 36 * u,
      height: 36 * u,
      borderRadius: 9 * u,
      backgroundColor: COLORS.background,
      alignItems: "center",
      justifyContent: "center",
    },
    content: {
      flex: 1,
      width: "100%",
      alignSelf: "center",
      alignItems: "center",
      justifyContent: "center",
      paddingTop: 22 * u,
      paddingBottom: 28 * u,
    },
    logo: {
      width: 66 * u,
      height: 62 * u,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 8 * u,
    },
    title: {
      fontFamily: "PlayfairDisplay_900Black_Italic",
      fontSize: 40 * u,
      lineHeight: 50 * u,
      paddingVertical: 4 * u,
      color: COLORS.navy,
      textAlign: "center",
      includeFontPadding: true,
      marginBottom: 10 * u,
    },
    subtitle: {
      fontFamily: "Poppins_400Regular",
      fontSize: 13 * u,
      lineHeight: 19 * u,
      color: COLORS.navy,
      textAlign: "center",
      includeFontPadding: true,
      paddingHorizontal: 24 * u,
      marginBottom: 20 * u,
    },
    linkText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 13 * u,
      color: COLORS.pink,
      textDecorationLine: "underline",
      includeFontPadding: true,
    },
    otpWrap: {
      width: 288 * u,
      height: 44 * u,
      position: "relative",
      marginTop: 6 * u,
      marginBottom: 24 * u,
    },
    otpRow: {
      width: "100%",
      height: "100%",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    otpBox: {
      width: 42 * u,
      height: 44 * u,
      borderWidth: 1.2 * u,
      borderColor: COLORS.border,
      borderRadius: 10 * u,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: COLORS.inputBg,
    },
    otpBoxActive: {
      borderColor: COLORS.pink,
    },
    otpDigit: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 16 * u,
      color: COLORS.navy,
      includeFontPadding: true,
    },
    hiddenOtp: {
      position: "absolute",
      inset: 0,
      opacity: 0.02,
      color: "transparent",
    },
    form: {
      width: 276 * u,
      alignSelf: "center",
    },
    btn: {
      width: "100%",
      height: 46 * u,
      borderRadius: 999,
      backgroundColor: COLORS.pink,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4 * u,
    },
    btnText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 13 * u,
      color: COLORS.white,
    },
    timer: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 16 * u,
      color: COLORS.navy,
      textAlign: "center",
      includeFontPadding: true,
      marginTop: 22 * u,
    },
    resend: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 12 * u,
      color: COLORS.pink,
      textAlign: "center",
      textDecorationLine: "underline",
      includeFontPadding: true,
      marginTop: 8 * u,
    },
    bottom: {
      width: "100%",
      height: 136 * u,
      position: "relative",
      backgroundColor: COLORS.pink,
      borderTopLeftRadius: 24 * u,
      borderTopRightRadius: 24 * u,
      overflow: "hidden",
    },
    error: {
      fontFamily: "Poppins_400Regular",
      fontSize: 10.5 * u,
      color: COLORS.pink,
      marginBottom: 8 * u,
      marginLeft: 4 * u,
    },
  });
