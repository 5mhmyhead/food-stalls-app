import AddOrderIcon from "@/assets/icons/add-order.svg";
import AnalyticsIcon from "@/assets/icons/analytics.svg";
import HistoryIcon from "@/assets/icons/history.svg";
import Kitty from "@/assets/icons/kitty.svg";
import MenuIcon from "@/assets/icons/knife.svg";
import PendingIcon from "@/assets/icons/pending.svg";
import Analytics from "@/components/Analytics";
import { F, Page, TintedIcon, u, type SvgIcon } from "@/components/Ui";
import { openManage } from "@/manageStore";
import { useSettings } from "@/settingsStore";
import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState, type ComponentType } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const SafeMaskedView = MaskedView as unknown as ComponentType<any>;

const S = {
  xs: 5 * u,
  sm: 8 * u,
  md: 13 * u,
  lg: 21 * u,
  xl: 34 * u,
};

const CARD_PINK = "#E86A8A";
const BTN_SECONDARY = "#F496B0";
const CREAM_SURFACE = "#F7ECE9";
const RADIUS_CARD = 24 * u;
const RADIUS_BTN = 16 * u;

type Listener = (open: boolean) => void;
let analyticsOpenValue = false;
const analyticsListeners = new Set<Listener>();

export function setAnalyticsOpen(open: boolean) {
  if (analyticsOpenValue === open) return;
  analyticsOpenValue = open;
  analyticsListeners.forEach((fn) => fn(open));
}

export function useAnalyticsOpen(): boolean {
  const [open, setOpen] = useState(analyticsOpenValue);

  useEffect(() => {
    setOpen(analyticsOpenValue);
    analyticsListeners.add(setOpen);
    return () => {
      analyticsListeners.delete(setOpen);
    };
  }, []);

  return open;
}

function MaskedIcon({
  Icon,
  width,
  height,
  color,
}: {
  Icon: ComponentType<{ width: number; height: number }>;
  width: number;
  height: number;
  color: string;
}) {
  return (
    <SafeMaskedView
      style={{ width, height }}
      maskElement={
        <View style={{ width, height, backgroundColor: "transparent" }}>
          <Icon width={width} height={height} />
        </View>
      }
    >
      <View style={{ flex: 1, backgroundColor: color }} />
    </SafeMaskedView>
  );
}

type Action = {
  title: string;
  Icon: SvgIcon;
  primary?: boolean;
  onPress: () => void;
};

function Bubble({
  size,
  top,
  right,
  left,
}: {
  size: number;
  top: number;
  right?: number;
  left?: number;
}) {
  return (
    <LinearGradient
      colors={["rgba(255,255,255,0.34)", "rgba(255,255,255,0.0)"]}
      start={{ x: 0.25, y: 0 }}
      end={{ x: 0.75, y: 1 }}
      pointerEvents="none"
      style={{
        position: "absolute",
        width: size * u,
        height: size * u,
        borderRadius: (size * u) / 2,
        top: top * u,
        ...(right !== undefined ? { right: right * u } : {}),
        ...(left !== undefined ? { left: left * u } : {}),
      }}
    />
  );
}

function Welcome({
  isAdmin,
  onOpenAnalytics,
}: {
  isAdmin: boolean;
  onOpenAnalytics: () => void;
}) {
  const router = useRouter();
  const { username } = useSettings();

  const buttons: Action[] = [
    {
      title: "Make an Order",
      Icon: AddOrderIcon,
      primary: true,
      onPress: () => router.navigate("/(tabs)/orders"),
    },
    {
      title: "View Menu",
      Icon: MenuIcon,
      onPress: () => router.navigate("/(tabs)/menu"),
    },
    {
      title: "Order History",
      Icon: HistoryIcon,
      onPress: () => router.navigate("/(tabs)/history"),
    },
    {
      title: "Pending Orders",
      Icon: PendingIcon,
      onPress: () => openManage(),
    },
  ];

  if (isAdmin) {
    buttons.push({
      title: "Analytics",
      Icon: AnalyticsIcon,
      onPress: onOpenAnalytics,
    });
  }

  return (
    <View
      style={{
        backgroundColor: CARD_PINK,
        borderRadius: RADIUS_CARD,
        paddingHorizontal: S.lg,
        paddingTop: S.lg,
        paddingBottom: 24 * u,
        overflow: "hidden",
      }}
    >
      <Bubble size={125} top={-18} right={-40} />
      <Bubble size={115} top={24} left={105} />
      <Bubble size={82} top={105} right={16} />
      <Bubble size={105} top={120} left={-32} />

      <MaskedIcon
        Icon={Kitty}
        width={68 * u}
        height={58 * u}
        color={CREAM_SURFACE}
      />

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontFamily: F.title,
          fontStyle: "italic",
          fontSize: 37 * u,
          lineHeight: 45 * u,
          color: CREAM_SURFACE,
          marginTop: 10 * u,
          includeFontPadding: false,
        }}
      >
        Welcome back, {username}!
      </Text>
      <Text
        style={{
          fontFamily: F.reg,
          fontSize: 15 * u,
          lineHeight: 21 * u,
          color: "rgba(247, 236, 233, 0.94)",
          marginTop: 8 * u,
          marginBottom: 20 * u,
        }}
      >
        {
          "Everything is fresh and in order today!\nWhat would you like to get started with?"
        }
      </Text>

      <View style={{ gap: 11 * u }}>
        {buttons.map((b) => {
          const fg = b.primary ? CARD_PINK : "#FFFFFF";
          return (
            <TouchableOpacity
              key={b.title}
              activeOpacity={0.85}
              onPress={b.onPress}
              style={{
                height: 48 * u,
                borderRadius: RADIUS_BTN,
                backgroundColor: b.primary ? CREAM_SURFACE : BTN_SECONDARY,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 10 * u,
                paddingHorizontal: 18 * u,
              }}
            >
              <TintedIcon
                Icon={b.Icon}
                width={18 * u}
                height={18 * u}
                color={fg}
              />
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 15.5 * u,
                  lineHeight: 20 * u,
                  color: fg,
                  includeFontPadding: false,
                }}
              >
                {b.title}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function Home() {
  const { role } = useSettings();
  const isAdmin = role === "admin";
  const [showAnalytics, setShowAnalytics] = useState(false);

  const openAnalytics = useCallback(() => {
    setShowAnalytics(true);
    setAnalyticsOpen(true);
  }, []);

  const closeAnalytics = useCallback(() => {
    setShowAnalytics(false);
    setAnalyticsOpen(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setShowAnalytics(false);
        setAnalyticsOpen(false);
      };
    }, []),
  );

  if (showAnalytics) {
    return <Analytics onBack={closeAnalytics} />;
  }

  return (
    <Page
      headerHeight={144}
      bubbles={[
        { size: 112, top: 10, left: 70 },
        { size: 185, top: -74, left: 182 },
        { size: 54, top: 84, left: 178 },
      ]}
      right={null}
    >
      <View style={{ marginTop: 18 * u, paddingBottom: S.xl }}>
        <Welcome isAdmin={isAdmin} onOpenAnalytics={openAnalytics} />
      </View>
    </Page>
  );
}
