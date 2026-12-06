import { initAuth, session, useAuthInitialized, useLoggedIn } from "@/auth";
import { hydrateCatalog } from "@/catalogStore";
import {
  CatLogo,
  FooterLink,
  PrimaryButton,
  authStyles,
} from "@/components/AuthKit";
import {
  clearNotice,
  hydrateOrders,
  showNotice,
  useManageState,
} from "@/manageStore";
import {
  PlayfairDisplay_900Black_Italic,
  useFonts,
} from "@expo-google-fonts/playfair-display";
import {
  Poppins_400Regular,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from "@expo-google-fonts/poppins";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Stack } from "expo-router";
import { type MutableRefObject, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Recover from "./recover";
import Reset from "./reset";
import Verify from "./verify";

const { width: SW, height: SH } = Dimensions.get("window");
const FW = Platform.OS === "web" ? Math.min(SW, SH * (390 / 844)) : SW;
const u = FW / 390;
const native = Platform.OS !== "web";

const PINK_MAIN = "#E86A8A";
const PINK_BORDER = "#F3A3B5";
const CREAM_BG = "#F7ECE9";
const INPUT_BG = "#F3E6E3";

type Go = (page: string, message?: string, params?: { email?: string }) => void;

const STEP_ORDER: Record<string, number> = {
  signin: 0,
  signup: 1,
  recover: 1,
  verify: 2,
  reset: 3,
};

function DesignBubble({
  size,
  left,
  top,
  bottom,
  opacity = 0.28,
}: {
  size: number;
  left: number;
  top?: number;
  bottom?: number;
  opacity?: number;
}) {
  return (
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
        top,
        bottom,
      }}
    />
  );
}

function SignInPinkTop() {
  return (
    <View
      pointerEvents="none"
      style={{
        height: 256 * u,
        backgroundColor: PINK_MAIN,
        borderBottomLeftRadius: 24 * u,
        borderBottomRightRadius: 24 * u,
        overflow: "hidden",
      }}
    >
      <DesignBubble
        size={148 * u}
        left={-28 * u}
        top={-38 * u}
        opacity={0.28}
      />
      <DesignBubble
        size={210 * u}
        left={178 * u}
        top={-16 * u}
        opacity={0.24}
      />
      <DesignBubble size={32 * u} left={64 * u} top={168 * u} opacity={0.3} />
    </View>
  );
}

function SignUpPinkTop() {
  return (
    <View
      pointerEvents="none"
      style={{
        height: 139 * u,
        backgroundColor: PINK_MAIN,
        borderBottomLeftRadius: 24 * u,
        borderBottomRightRadius: 24 * u,
        overflow: "hidden",
      }}
    >
      <DesignBubble size={136 * u} left={39 * u} top={-32 * u} opacity={0.28} />
      <DesignBubble size={82 * u} left={269 * u} top={62 * u} opacity={0.26} />
      <DesignBubble size={26 * u} left={199 * u} top={94 * u} opacity={0.3} />
    </View>
  );
}

function AuthPinkBottom() {
  return (
    <View
      pointerEvents="none"
      style={{
        height: 88 * u,
        backgroundColor: PINK_MAIN,
        borderTopLeftRadius: 24 * u,
        borderTopRightRadius: 24 * u,
        overflow: "hidden",
      }}
    >
      <DesignBubble
        size={96 * u}
        left={48 * u}
        bottom={-22 * u}
        opacity={0.26}
      />
      <DesignBubble
        size={28 * u}
        left={172 * u}
        bottom={30 * u}
        opacity={0.3}
      />
      <DesignBubble
        size={136 * u}
        left={232 * u}
        bottom={-52 * u}
        opacity={0.26}
      />
    </View>
  );
}

function Toast() {
  const { notice } = useManageState();
  const loggedIn = useLoggedIn();
  const slide = useRef(new Animated.Value(0)).current;
  const dragX = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const dismissing = useRef(false);
  const autoAnim = useRef<Animated.CompositeAnimation | null>(null);

  const visible = notice !== null && (notice.scope === "auth") === !loggedIn;

  const dismissUp = useRef(() => {
    if (dismissing.current) return;
    dismissing.current = true;
    autoAnim.current?.stop();
    Animated.timing(dragY, {
      toValue: -180 * u,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: native,
    }).start(() => {
      clearNotice();
    });
  }).current;

  const dismissHorizontal = useRef((dir: 1 | -1) => {
    if (dismissing.current) return;
    dismissing.current = true;
    autoAnim.current?.stop();
    Animated.timing(dragX, {
      toValue: dir * FW,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: native,
    }).start(() => {
      clearNotice();
    });
  }).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
      onPanResponderMove: (_, g) => {
        if (dismissing.current) return;
        const nextY = g.dy < 0 ? g.dy : g.dy * 0.25;
        dragX.setValue(g.dx);
        dragY.setValue(nextY);
      },
      onPanResponderRelease: (_, g) => {
        if (dismissing.current) return;
        if (g.dy < -16 * u || g.vy < -0.35) {
          dismissUp();
          return;
        }
        if (Math.abs(g.dx) > 48 * u || Math.abs(g.vx) > 0.6) {
          dismissHorizontal(g.dx >= 0 ? 1 : -1);
          return;
        }
        Animated.parallel([
          Animated.spring(dragX, {
            toValue: 0,
            useNativeDriver: native,
            friction: 7,
            tension: 95,
          }),
          Animated.spring(dragY, {
            toValue: 0,
            useNativeDriver: native,
            friction: 7,
            tension: 95,
          }),
        ]).start();
      },
      onPanResponderTerminate: () => {
        if (dismissing.current) return;
        Animated.parallel([
          Animated.spring(dragX, {
            toValue: 0,
            useNativeDriver: native,
            friction: 7,
            tension: 95,
          }),
          Animated.spring(dragY, {
            toValue: 0,
            useNativeDriver: native,
            friction: 7,
            tension: 95,
          }),
        ]).start();
      },
    }),
  ).current;

  useEffect(() => {
    if (!notice || !visible) return;
    dismissing.current = false;
    dragX.setValue(0);
    dragY.setValue(0);
    slide.setValue(0);

    const animation = Animated.sequence([
      Animated.spring(slide, {
        toValue: 1,
        damping: 20,
        stiffness: 220,
        mass: 0.85,
        useNativeDriver: native,
      }),
      Animated.delay(2800),
      Animated.timing(slide, {
        toValue: 0,
        duration: 280,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: native,
      }),
    ]);
    autoAnim.current = animation;
    animation.start(({ finished }) => {
      if (finished && !dismissing.current) clearNotice();
    });
    return () => animation.stop();
  }, [notice?.id, visible]);

  if (!notice || !visible) return null;

  const enterTranslateY = slide.interpolate({
    inputRange: [0, 1],
    outputRange: [-180 * u, 0],
  });
  const translateY = Animated.add(enterTranslateY, dragY);
  const opacity = slide.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0, 1, 1],
    extrapolate: "clamp",
  });

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        top: 28 * u,
        left: 0,
        right: 0,
        alignItems: "center",
        zIndex: 100,
        elevation: 100,
      }}
    >
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          width: FW - 36 * u,
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#EBD9D5",
          borderWidth: 1,
          borderColor: "#F2BFCB",
          borderRadius: 14 * u,
          paddingVertical: 8 * u,
          paddingHorizontal: 12 * u,
          opacity,
          transform: [{ translateX: dragX }, { translateY }],
        }}
      >
        <CatLogo />
        <Text
          style={{
            flex: 1,
            fontFamily: "Poppins_600SemiBold",
            fontSize: 19 * u,
            lineHeight: 26 * u,
            color: "#243759",
            textAlign: "center",
          }}
        >
          {notice.text}
        </Text>
      </Animated.View>
    </View>
  );
}

function AuthInput({
  label,
  icon,
  placeholder,
  value,
  onChangeText,
  keyboardType = "default",
  secure = false,
}: {
  label: string;
  icon: "person-circle-outline" | "mail-outline" | "lock-closed-outline";
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: "default" | "email-address";
  secure?: boolean;
}) {
  const [hidden, setHidden] = useState(secure);

  return (
    <View>
      <Text
        style={{
          fontFamily: "Poppins_600SemiBold",
          fontSize: 12 * u,
          color: "#6E7382",
          marginBottom: 6 * u,
          includeFontPadding: true,
        }}
      >
        {label}
      </Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          height: 44 * u,
          backgroundColor: INPUT_BG,
          borderWidth: 1.2,
          borderColor: PINK_BORDER,
          borderRadius: 12 * u,
          paddingHorizontal: 12 * u,
        }}
      >
        <Ionicons name={icon} size={20 * u} color={PINK_MAIN} />
        <View
          style={{
            width: 1,
            height: 22 * u,
            backgroundColor: PINK_BORDER,
            marginHorizontal: 10 * u,
          }}
        />
        <TextInput
          placeholder={placeholder}
          placeholderTextColor="#9A9FA9"
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          secureTextEntry={secure && hidden}
          autoCapitalize="none"
          autoCorrect={false}
          style={{
            flex: 1,
            fontFamily: "Poppins_400Regular",
            fontSize: 13 * u,
            color: "#243759",
            paddingVertical: 0,
          }}
        />
        {secure ? (
          <TouchableOpacity
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={8}
            activeOpacity={0.75}
          >
            <Ionicons
              name={hidden ? "eye-off-outline" : "eye-outline"}
              size={18 * u}
              color={PINK_MAIN}
            />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

function SignInForm({ go }: { go: Go }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSignIn = async () => {
    if (submitting) return;
    setErrorMsg("");
    setSubmitting(true);
    const err = await session.signInWithCredentials(username, password);
    setSubmitting(false);
    if (err) {
      setErrorMsg(err);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: CREAM_BG }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "space-between" }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SignInPinkTop />

        <View
          style={{
            flex: 1,
            paddingHorizontal: 28 * u,
            paddingTop: 28 * u,
            paddingBottom: 24 * u,
            justifyContent: "center",
          }}
        >
          <View style={{ alignItems: "center", marginBottom: 22 * u }}>
            <CatLogo />
            <Text
              style={[
                authStyles.title,
                {
                  fontSize: 42 * u,
                  lineHeight: 56 * u,
                  paddingVertical: 4 * u,
                  includeFontPadding: true,
                  color: "#243759",
                  marginTop: 8 * u,
                  marginBottom: 0,
                },
              ]}
            >
              Sign in
            </Text>
          </View>

          <View style={{ gap: 14 * u }}>
            <AuthInput
              label="Username"
              icon="person-circle-outline"
              placeholder="dwyane.sido"
              value={username}
              onChangeText={(text) => {
                setUsername(text);
                if (errorMsg) setErrorMsg("");
              }}
            />
            <AuthInput
              label="Password"
              icon="lock-closed-outline"
              placeholder="••••••••••••"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errorMsg) setErrorMsg("");
              }}
              secure
            />
          </View>

          {errorMsg ? (
            <Text
              style={{
                fontFamily: "Poppins_400Regular",
                fontSize: 10.5 * u,
                color: "#E8708C",
                marginTop: 6 * u,
                marginLeft: 4 * u,
              }}
            >
              {errorMsg}
            </Text>
          ) : null}

          <Text
            style={[
              authStyles.forgot,
              {
                color: "#F396B0",
                fontFamily: "Poppins_600SemiBold",
                fontSize: 11 * u,
                marginTop: 8 * u,
                marginBottom: 18 * u,
              },
            ]}
            onPress={() => go("recover")}
          >
            Forgot Password?
          </Text>

          <PrimaryButton
            title={submitting ? "Signing in..." : "Sign in"}
            onPress={onSignIn}
          />

          <View style={{ marginTop: 14 * u }}>
            <FooterLink
              prefix="Don't have an account?"
              link="Sign up"
              onPress={() => go("signup")}
            />
          </View>
        </View>

        <AuthPinkBottom />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SignUpForm({
  go,
  signingUpRef,
  onSignUpDone,
}: {
  go: Go;
  signingUpRef: MutableRefObject<boolean>;
  onSignUpDone: () => void;
}) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSignUp = async () => {
    if (submitting) return;
    setErrorMsg("");
    setSubmitting(true);
    signingUpRef.current = true;
    const err = await session.signUpAccount({
      username,
      email,
      password,
      confirm,
    });
    if (err) {
      signingUpRef.current = false;
      setSubmitting(false);
      setErrorMsg(err);
      return;
    }
    if (typeof session.signOut === "function") {
      await session.signOut();
    }
    setSubmitting(false);
    signingUpRef.current = false;
    onSignUpDone();
    go("signin", "Account Created\nSuccessfully!");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: CREAM_BG }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "space-between" }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <SignUpPinkTop />

        <View
          style={{
            flex: 1,
            paddingHorizontal: 28 * u,
            paddingTop: 18 * u,
            paddingBottom: 20 * u,
            justifyContent: "center",
          }}
        >
          <View style={{ alignItems: "center", marginBottom: 16 * u }}>
            <CatLogo />
            <Text
              style={[
                authStyles.title,
                {
                  fontSize: 42 * u,
                  lineHeight: 54 * u,
                  paddingVertical: 4 * u,
                  includeFontPadding: true,
                  color: "#243759",
                  marginTop: 6 * u,
                  marginBottom: 0,
                },
              ]}
            >
              Sign up
            </Text>
          </View>

          <View style={{ gap: 11 * u }}>
            <AuthInput
              label="Username"
              icon="person-circle-outline"
              placeholder="dwyane.sido"
              value={username}
              onChangeText={(text) => {
                setUsername(text);
                if (errorMsg) setErrorMsg("");
              }}
            />
            <AuthInput
              label="Email"
              icon="mail-outline"
              placeholder="dwyanesido@gmail.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errorMsg) setErrorMsg("");
              }}
              keyboardType="email-address"
            />
            <AuthInput
              label="Password"
              icon="lock-closed-outline"
              placeholder="••••••••••••"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errorMsg) setErrorMsg("");
              }}
              secure
            />
            <AuthInput
              label="Confirm Password"
              icon="lock-closed-outline"
              placeholder="••••••••••••"
              value={confirm}
              onChangeText={(text) => {
                setConfirm(text);
                if (errorMsg) setErrorMsg("");
              }}
              secure
            />
          </View>

          {errorMsg ? (
            <Text
              style={{
                fontFamily: "Poppins_400Regular",
                fontSize: 10.5 * u,
                color: "#E8708C",
                marginTop: 6 * u,
                marginLeft: 4 * u,
              }}
            >
              {errorMsg}
            </Text>
          ) : null}

          <View style={{ marginTop: 18 * u }}>
            <PrimaryButton
              title={submitting ? "Creating..." : "Sign up"}
              onPress={onSignUp}
            />
          </View>

          <View style={{ marginTop: 12 * u }}>
            <FooterLink
              prefix="Already have an account?"
              link="Sign in"
              onPress={() => go("signin")}
            />
          </View>
        </View>

        <AuthPinkBottom />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function AuthFlow({
  signingUpRef,
  onSignUpDone,
}: {
  signingUpRef: MutableRefObject<boolean>;
  onSignUpDone: () => void;
}) {
  const [page, setPage] = useState("signin");
  const [recoverEmail, setRecoverEmail] = useState("");
  const [direction, setDirection] = useState<1 | -1>(1);
  const progress = useRef(new Animated.Value(1)).current;

  const go: Go = (next, message, params) => {
    if (next === page) {
      if (message) showNotice(message, "auth");
      return;
    }
    if (params?.email !== undefined) {
      setRecoverEmail(params.email);
    }

    const currentRank = STEP_ORDER[page] ?? 0;
    const nextRank = STEP_ORDER[next] ?? 0;
    const isForward = nextRank > currentRank;

    setDirection(isForward ? 1 : -1);
    setPage(next);
    if (message) showNotice(message, "auth");

    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    }).start();
  };

  const renderForm = (key: string) => {
    if (key === "signup") {
      return (
        <SignUpForm
          go={go}
          signingUpRef={signingUpRef}
          onSignUpDone={onSignUpDone}
        />
      );
    }
    if (key === "recover") return <Recover go={go} />;
    if (key === "verify") return <Verify go={go} email={recoverEmail} />;
    if (key === "reset") return <Reset go={go} email={recoverEmail} />;
    return <SignInForm go={go} />;
  };

  const incomingX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [direction * SW * 0.25, 0],
  });

  const incomingOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  return (
    <View style={{ flex: 1, backgroundColor: CREAM_BG, overflow: "hidden" }}>
      <Animated.View
        style={{
          flex: 1,
          opacity: incomingOpacity,
          transform: [{ translateX: incomingX }],
        }}
      >
        {renderForm(page)}
      </Animated.View>
    </View>
  );
}

export default function RootLayout() {
  const loggedIn = useLoggedIn();
  const authInitialized = useAuthInitialized();
  const [, forceSync] = useState(0);
  const signingUpRef = useRef(false);
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_900Black_Italic,
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const rootSlide = useRef(new Animated.Value(0)).current;
  const isFirstRender = useRef(true);
  const prevLoggedInRef = useRef<boolean | null>(null);

  useEffect(() => {
    initAuth();
  }, []);

  useEffect(() => {
    if (loggedIn && !signingUpRef.current) {
      hydrateCatalog();
      hydrateOrders();
    }
  }, [loggedIn]);

  useEffect(() => {
    if (!authInitialized) return;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      prevLoggedInRef.current = loggedIn;
      return;
    }
    if (signingUpRef.current) {
      prevLoggedInRef.current = loggedIn;
      return;
    }
    if (prevLoggedInRef.current !== loggedIn) {
      prevLoggedInRef.current = loggedIn;
      rootSlide.setValue(loggedIn ? SW * 0.25 : -SW * 0.25);
      Animated.timing(rootSlide, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: native,
      }).start();
    }
  }, [loggedIn, authInitialized]);

  if (!fontsLoaded || !authInitialized) return null;

  const showHome = loggedIn && !signingUpRef.current;

  return (
    <View style={{ flex: 1, backgroundColor: CREAM_BG, overflow: "hidden" }}>
      <Animated.View
        style={{ flex: 1, transform: [{ translateX: rootSlide }] }}
      >
        {showHome ? (
          <Stack
            screenOptions={{
              headerShown: false,
              animation: "none",
              contentStyle: { backgroundColor: CREAM_BG },
            }}
          />
        ) : (
          <AuthFlow
            signingUpRef={signingUpRef}
            onSignUpDone={() => forceSync((n) => n + 1)}
          />
        )}
      </Animated.View>
      <Toast />
    </View>
  );
}
