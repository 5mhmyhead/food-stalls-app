import Kitty from "@/assets/icons/kitty.svg";
import MailIcon from "@/assets/icons/mail.svg";
import { setPasswordRecoveryMode } from "@/auth";
import { TintedIcon } from "@/components/AuthKit";
import { showNotice } from "@/manageStore";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter, type Href } from "expo-router";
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
  muted: "#6E7382",
  border: "#F3A3B5",
  inputBg: "#F3E6E3",
  placeholder: "#9A9FA9",
  white: "#FFFFFF",
};

type Go = (page: string, message?: string, params?: { email?: string }) => void;

function getApiBaseUrl(): string {
  const apiUrl =
    process.env.EXPO_PUBLIC_API_URL || "https://kawaii-mail-server.vercel.app";
  return apiUrl.replace(/\/$/, "");
}

export default function Recover({ go }: { go?: Go }) {
  const router = useRouter();
  const { width: rawSW, height: rawSH } = useWindowDimensions();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const SW = mounted ? rawSW : 390;
  const SH = mounted ? rawSH : 844;
  const FW = Math.min(SW, SH * (390 / 844));
  const u = FW / 390;
  const styles = useMemo(() => createStyles(u), [u]);

  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [sending, setSending] = useState(false);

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

  const onSendCode = async () => {
    if (sending) return;

    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return setErrorMsg("Please enter your email address.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return setErrorMsg("Please enter a valid email address.");
    }

    setErrorMsg("");
    setSending(true);
    setPasswordRecoveryMode(true);

    try {
      const url = `${getApiBaseUrl()}/api/pos`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_recovery_code",
          payload: { email: trimmed },
        }),
      });

      const rawText = await res.text();
      let body: any = null;
      try {
        body = rawText ? JSON.parse(rawText) : null;
      } catch {
        setSending(false);
        setErrorMsg(
          `Server error (${res.status}) from ${url}: ${rawText.slice(0, 80)}`,
        );
        return;
      }

      if (!res.ok) {
        setSending(false);
        setErrorMsg(body?.error || "Cannot find email");
        return;
      }

      setSending(false);
      navigate(
        "verify",
        { pathname: "/verify", params: { email: trimmed } } as Href,
        "Verification code sent\nto your email!",
        { email: trimmed },
      );
    } catch (err: any) {
      setSending(false);
      setErrorMsg(err?.message || "Failed to send code.");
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
            {bubble(136 * u, 38 * u, -48 * u, undefined, 0.28)}
            {bubble(248 * u, 150 * u, -22 * u, undefined, 0.24)}
            {bubble(36 * u, 56 * u, 116 * u, undefined, 0.3)}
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

            <Text style={styles.title}>{"Recover\nAccount"}</Text>
            <Text style={styles.subtitle}>
              {
                "Please enter your email address\nto receive a verification code"
              }
            </Text>

            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <View style={styles.inputBox}>
                  <TintedIcon
                    Icon={MailIcon}
                    width={20 * u}
                    height={20 * u}
                    color={COLORS.pink}
                  />
                  <View style={styles.divider} />
                  <TextInput
                    value={email}
                    onChangeText={(t) => {
                      setEmail(t);
                      setErrorMsg("");
                    }}
                    placeholder="dwyanesido@gmail.com"
                    placeholderTextColor={COLORS.placeholder}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="off"
                    textContentType="none"
                    importantForAutofill="no"
                    autoCorrect={false}
                    editable={!sending}
                    selectionColor={COLORS.pink}
                    style={styles.input}
                  />
                </View>
              </View>

              {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

              <TouchableOpacity
                style={[styles.btn, sending && { opacity: 0.75 }]}
                onPress={onSendCode}
                disabled={sending}
                activeOpacity={0.85}
              >
                {sending ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <Text style={styles.btnText}>Send Code</Text>
                )}
              </TouchableOpacity>

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>
                  Remember your credentials?{" "}
                </Text>
                <TouchableOpacity
                  onPress={() => navigate("signin", "/")}
                  activeOpacity={0.75}
                >
                  <Text style={styles.linkText}>Log in</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* footer */}
          <View style={styles.bottom}>
            {bubble(112 * u, 36 * u, undefined, 16 * u, 0.28)}
            {bubble(232 * u, 198 * u, undefined, -88 * u, 0.28)}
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
      height: 224 * u,
      backgroundColor: COLORS.pink,
      borderBottomLeftRadius: 24 * u,
      borderBottomRightRadius: 24 * u,
      overflow: "hidden",
      position: "relative",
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
      lineHeight: 46 * u,
      paddingVertical: 4 * u,
      color: COLORS.navy,
      textAlign: "center",
      includeFontPadding: true,
      marginBottom: 12 * u,
    },
    subtitle: {
      fontFamily: "Poppins_400Regular",
      fontSize: 13 * u,
      lineHeight: 19 * u,
      color: COLORS.navy,
      textAlign: "center",
      paddingHorizontal: 24 * u,
      marginBottom: 22 * u,
    },
    form: {
      width: 276 * u,
      alignSelf: "center",
    },
    field: {
      width: "100%",
      marginBottom: 8 * u,
    },
    label: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 12 * u,
      color: COLORS.muted,
      includeFontPadding: true,
      marginBottom: 6 * u,
    },
    inputBox: {
      width: "100%",
      height: 44 * u,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: COLORS.inputBg,
      borderWidth: 1.2 * u,
      borderColor: COLORS.border,
      borderRadius: 12 * u,
      paddingHorizontal: 12 * u,
    },
    divider: {
      width: 1 * u,
      height: 22 * u,
      backgroundColor: COLORS.border,
      marginHorizontal: 10 * u,
    },
    input: {
      flex: 1,
      minWidth: 0,
      height: "100%",
      fontFamily: "Poppins_400Regular",
      fontSize: 13 * u,
      color: COLORS.navy,
      paddingVertical: 0,
      ...(Platform.OS === "web"
        ? ({
            outlineStyle: "none",
            WebkitBoxShadow: `0 0 0 1000px ${COLORS.inputBg} inset`,
            WebkitTextFillColor: COLORS.navy,
          } as any)
        : {}),
    },
    btn: {
      width: "100%",
      height: 46 * u,
      borderRadius: 999,
      backgroundColor: COLORS.pink,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 14 * u,
    },
    btnText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 13 * u,
      color: COLORS.white,
    },
    footerRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      flexWrap: "wrap",
      marginTop: 18 * u,
    },
    footerText: {
      fontFamily: "Poppins_400Regular",
      fontSize: 11.5 * u,
      color: COLORS.navy,
      includeFontPadding: true,
    },
    linkText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 11.5 * u,
      color: COLORS.pink,
      textDecorationLine: "underline",
      includeFontPadding: true,
    },
    bottom: {
      width: "100%",
      height: 152 * u,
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
      marginTop: 2 * u,
      marginBottom: 4 * u,
      marginLeft: 4 * u,
    },
  });
