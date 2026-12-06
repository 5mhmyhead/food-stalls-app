import Kitty from "@/assets/icons/kitty.svg";
import { session } from "@/auth";
import { TintedIcon } from "@/components/AuthKit";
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
  background: "#FBE6E2",
  pink: "#E9698A",
  navy: "#243759",
  border: "#F3A3AF",
  inputBg: "#E6DDDB",
  white: "#FFFFFF",
};

function SignedOffAllBanner({ u = 1 }: { u?: number }) {
  const params = useLocalSearchParams<{ signedOutAll?: string }>();
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || Platform.OS !== "web") return;
    if (params.signedOutAll === "1") {
      setVisible(true);
    }
  }, [mounted, params.signedOutAll]);

  if (!mounted || Platform.OS !== "web" || !visible) {
    return null;
  }

  return (
    <View
      style={[
        bannerStyles.pill,
        {
          borderRadius: 22 * u,
          paddingHorizontal: 18 * u,
          paddingVertical: 10 * u,
          gap: 12 * u,
          top: 22 * u,
        },
      ]}
    >
      <TintedIcon
        Icon={Kitty}
        width={42 * u}
        height={40 * u}
        color={COLORS.navy}
      />
      <Text
        style={[bannerStyles.text, { fontSize: 15 * u, lineHeight: 20 * u }]}
      >
        {"Signed off on all\ndevices!!"}
      </Text>
    </View>
  );
}

const bannerStyles = StyleSheet.create({
  pill: {
    position: "absolute",
    alignSelf: "center",
    zIndex: 20,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.inputBg,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  text: {
    fontFamily: "Poppins_700Bold",
    color: COLORS.navy,
    textAlign: "center",
  },
});

export default function SignIn() {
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

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSignIn = async () => {
    if (submitting) return;
    setErrorMsg("");
    setSubmitting(true);

    const err = await session.signInWithCredentials(identifier, password);
    setSubmitting(false);

    if (err) {
      setErrorMsg(err);
      return;
    }

    router.replace("/(tabs)/home" as Href);
  };

  const bubble = (size: number, left: number, top: number, opacity = 0.42) => (
    <LinearGradient
      colors={[`rgba(255,255,255,${opacity})`, "rgba(255,255,255,0)"]}
      start={{ x: 0.15, y: 0.15 }}
      end={{ x: 0.85, y: 0.85 }}
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: size / 2,
        left,
        top,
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
            minHeight: Math.max(SH, 844 * u),
            justifyContent: "space-between",
          }}
        >
          {/* header */}
          <View style={styles.header}>
            {bubble(148 * u, SW * 0.14, -46 * u, 0.44)}
            {bubble(215 * u, SW * 0.46, 6 * u, 0.36)}
            {bubble(34 * u, SW * 0.27, 172 * u, 0.45)}
            <SignedOffAllBanner u={u} />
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

            <Text style={styles.title}>Sign in</Text>

            <View style={styles.form}>
              <View style={styles.field}>
                <Text style={styles.label}>Username</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    value={identifier}
                    onChangeText={(t) => {
                      setIdentifier(t);
                      setErrorMsg("");
                    }}
                    placeholder="dwyane.sido"
                    placeholderTextColor="rgba(36, 55, 89, 0.42)"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!submitting}
                    selectionColor={COLORS.pink}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    value={password}
                    onChangeText={(t) => {
                      setPassword(t);
                      setErrorMsg("");
                    }}
                    placeholder="••••••••••••"
                    placeholderTextColor="rgba(36, 55, 89, 0.42)"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!submitting}
                    selectionColor={COLORS.pink}
                    style={styles.input}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                  >
                    <Text style={styles.toggleText}>
                      {showPassword ? "Hide" : "Show"}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={() => router.push("/recover" as Href)}
                  style={styles.forgotBtn}
                >
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>

              {errorMsg ? <Text style={styles.error}>{errorMsg}</Text> : null}

              <TouchableOpacity
                style={[styles.btn, submitting && { opacity: 0.7 }]}
                onPress={onSignIn}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator color={COLORS.white} size="small" />
                ) : (
                  <Text style={styles.btnText}>Sign in</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>
                Don&apos;t have an account?{" "}
              </Text>
              <Text
                style={styles.linkText}
                onPress={() => router.push("/sign-up" as Href)}
              >
                Sign up
              </Text>
            </View>
          </View>

          {/* footer */}
          <View style={styles.bottom}>
            {bubble(34 * u, SW * 0.47, 14 * u, 0.44)}
            {bubble(110 * u, SW * 0.56, 12 * u, 0.42)}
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
      height: 220 * u,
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
      paddingTop: 18 * u,
      paddingBottom: 20 * u,
    },
    logo: {
      width: 66 * u,
      height: 62 * u,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 4 * u,
    },
    title: {
      fontFamily: "PlayfairDisplay_900Black_Italic",
      fontSize: 40 * u,
      lineHeight: 44 * u,
      color: COLORS.navy,
      textAlign: "center",
      includeFontPadding: false,
      marginBottom: 14 * u,
    },
    form: {
      width: 276 * u,
      alignSelf: "center",
    },
    field: {
      width: "100%",
      marginBottom: 12 * u,
    },
    label: {
      fontFamily: "Poppins_400Regular",
      fontSize: 11 * u,
      color: COLORS.navy,
      marginBottom: 5 * u,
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
    input: {
      flex: 1,
      minWidth: 0,
      height: "100%",
      fontFamily: "Poppins_400Regular",
      fontSize: 12 * u,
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
    toggleText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 10.5 * u,
      color: COLORS.navy,
      marginLeft: 8 * u,
    },
    forgotBtn: {
      alignSelf: "flex-end",
      marginTop: 6 * u,
    },
    forgotText: {
      fontFamily: "Poppins_400Regular",
      fontSize: 10.5 * u,
      color: COLORS.pink,
    },
    btn: {
      width: "100%",
      height: 46 * u,
      borderRadius: 999,
      backgroundColor: COLORS.pink,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 8 * u,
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
      marginTop: 18 * u,
    },
    footerText: {
      fontFamily: "Poppins_400Regular",
      fontSize: 11 * u,
      color: COLORS.navy,
    },
    linkText: {
      fontFamily: "Poppins_600SemiBold",
      fontSize: 11 * u,
      color: COLORS.pink,
      textDecorationLine: "underline",
    },
    bottom: {
      width: "100%",
      height: 74 * u,
      position: "relative",
      backgroundColor: COLORS.pink,
      borderTopLeftRadius: 24 * u,
      borderTopRightRadius: 24 * u,
      overflow: "hidden",
    },
    error: {
      fontFamily: "Poppins_400Regular",
      fontSize: 11 * u,
      color: COLORS.pink,
      marginTop: 2 * u,
      marginBottom: 4 * u,
    },
  });
