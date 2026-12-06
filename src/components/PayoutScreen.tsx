import { useCatalog } from "@/catalogStore";
import {
  COLORS,
  Card,
  F,
  Heading,
  IconBtn,
  Page,
  PillButton,
  u,
} from "@/components/Ui";
import { peso } from "@/data/products";
import { addOrder, makeOrderId, todayLabel } from "@/manageStore";
import { buildCart, clearCart, setQty, useOrderState } from "@/orderStore";
import { closePayout } from "@/payoutStore";
import { useSettings } from "@/settingsStore";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Text, TouchableOpacity, View } from "react-native";

const modes = ["Dine In", "Take Out", "Delivery"];

export default function PayoutScreen() {
  const router = useRouter();
  const { products } = useCatalog();
  const { qty } = useOrderState();
  const { username } = useSettings();
  const [mode, setMode] = useState("Dine In");
  const [orderId] = useState(() => makeOrderId());
  const date = todayLabel();
  const cashier = username?.trim() ? username : "Staff";

  // sliding pill for the mode selector
  const [trackW, setTrackW] = useState(0);
  const slide = useRef(new Animated.Value(0)).current;
  const tabW = trackW / modes.length;

  useEffect(() => {
    if (!tabW) return;
    Animated.spring(slide, {
      toValue: modes.indexOf(mode) * tabW,
      useNativeDriver: true,
      friction: 8,
      tension: 70,
    }).start();
  }, [mode, tabW]);

  const lines = useMemo(() => buildCart(qty, products), [qty, products]);
  const subtotal = lines.reduce(
    (sum, l) => sum + Math.max(l.old, l.price) * l.qty,
    0,
  );
  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const discount = subtotal - total;
  const empty = lines.length === 0;

  const onComplete = () => {
    if (empty) return;
    addOrder({
      id: orderId,
      total,
      mode,
      color: lines[0].color,
      items: lines.map((l) => ({
        id: l.id,
        name: l.name,
        qty: l.qty,
        price: l.price,
      })),
    });
    clearCart();
    closePayout();
    router.navigate("/orders");
  };

  return (
    <Page
      headerHeight={136}
      bubbles={[
        { size: 165, top: -64, left: 68 },
        { size: 112, top: 44, left: 176 },
        { size: 46, top: -8, left: 236 },
      ]}
      left={<IconBtn name="arrow-back" onPress={closePayout} />}
      right={null}
    >
      {/* Mode Selector Pill Track */}
      <View
        style={{
          backgroundColor: "#EFE5E3",
          borderRadius: 22 * u,
          padding: 4 * u,
          marginTop: 4 * u,
        }}
      >
        <View
          style={{ flexDirection: "row" }}
          onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
        >
          {trackW > 0 && (
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                width: tabW,
                borderRadius: 18 * u,
                backgroundColor: COLORS.pink,
                transform: [{ translateX: slide }],
              }}
            />
          )}

          {modes.map((m) => {
            const active = m === mode;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => setMode(m)}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  height: 36 * u,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text
                  style={{
                    fontFamily: F.bold,
                    fontSize: 13 * u,
                    color: active ? "#FFFFFF" : COLORS.navy,
                    includeFontPadding: false,
                  }}
                >
                  {m}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Order Metadata Card */}
      <Card
        style={{
          marginTop: 14 * u,
          paddingHorizontal: 18 * u,
          paddingVertical: 14 * u,
          borderRadius: 18 * u,
          backgroundColor: "#EFE5E3",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: F.bold,
                fontSize: 13 * u,
                color: COLORS.navy,
                includeFontPadding: false,
              }}
            >
              Order ID
            </Text>
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 11 * u,
                color: "#7C8190",
                marginTop: 2 * u,
                includeFontPadding: false,
              }}
            >
              #{orderId}
            </Text>
          </View>

          <View style={{ alignItems: "center" }}>
            <Text
              style={{
                fontFamily: F.bold,
                fontSize: 13 * u,
                color: COLORS.navy,
                includeFontPadding: false,
              }}
            >
              Order Date
            </Text>
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 11 * u,
                color: "#7C8190",
                marginTop: 2 * u,
                includeFontPadding: false,
              }}
            >
              {date}
            </Text>
          </View>

          <View style={{ alignItems: "flex-end" }}>
            <Text
              style={{
                fontFamily: F.bold,
                fontSize: 13 * u,
                color: COLORS.navy,
                includeFontPadding: false,
              }}
            >
              Cashier
            </Text>
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 11 * u,
                color: "#7C8190",
                marginTop: 2 * u,
                includeFontPadding: false,
              }}
            >
              {cashier}
            </Text>
          </View>
        </View>
      </Card>

      {/* Order Details Section */}
      <View style={{ marginTop: 18 * u, marginBottom: 10 * u }}>
        <Heading size={24}>Order Details</Heading>
      </View>

      <View style={{ gap: 11 * u }}>
        {empty && (
          <Card
            style={{
              padding: 18 * u,
              alignItems: "center",
              borderRadius: 18 * u,
              backgroundColor: "#EFE5E3",
            }}
          >
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 12.5 * u,
                color: COLORS.navy,
              }}
            >
              No meals added yet. Tap Add Another to pick some.
            </Text>
          </Card>
        )}

        {lines.map((l) => (
          <Card
            key={l.id}
            style={{
              paddingHorizontal: 14 * u,
              paddingVertical: 14 * u,
              borderRadius: 18 * u,
              backgroundColor: "#EFE5E3",
              flexDirection: "row",
              alignItems: "center",
              gap: 12 * u,
            }}
          >
            <View
              style={{
                width: 32 * u,
                height: 32 * u,
                borderRadius: 16 * u,
                backgroundColor: "#F6C3CF",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 11 * u,
                  color: "#E86A8A",
                  includeFontPadding: false,
                }}
              >
                {l.qty}x
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: F.bold,
                  fontSize: 14.5 * u,
                  color: COLORS.navy,
                  includeFontPadding: false,
                }}
              >
                {l.name}
              </Text>
              <Text
                style={{
                  fontFamily: F.reg,
                  fontSize: 10 * u,
                  color: "#7C8190",
                  marginTop: 2 * u,
                  includeFontPadding: false,
                }}
              >
                {l.category}
              </Text>
            </View>

            <View style={{ alignItems: "flex-end" }}>
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 19 * u,
                  color: COLORS.navy,
                  includeFontPadding: false,
                }}
              >
                {peso(l.price * l.qty)}
              </Text>
              {l.old > l.price ? (
                <Text
                  style={{
                    fontFamily: F.semi,
                    fontSize: 10.5 * u,
                    color: "#F396B0",
                    textDecorationLine: "line-through",
                    marginTop: 1 * u,
                    includeFontPadding: false,
                  }}
                >
                  {peso(l.old * l.qty)}
                </Text>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={() => setQty(l.id, 0)}
              activeOpacity={0.85}
              hitSlop={6}
            >
              <Ionicons
                name="trash-outline"
                size={18 * u}
                color={COLORS.pink}
              />
            </TouchableOpacity>
          </Card>
        ))}
      </View>

      {/* Add Another Pill */}
      <View style={{ flexDirection: "row", marginTop: 12 * u }}>
        <View style={{ width: 128 * u }}>
          <PillButton
            title="Add Another"
            onPress={() => {
              closePayout();
              router.navigate("/orders");
            }}
          />
        </View>
      </View>

      {/* Summary & Complete Order Card */}
      <Card
        style={{
          marginTop: 14 * u,
          padding: 18 * u,
          borderRadius: 18 * u,
          backgroundColor: "#EFE5E3",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontFamily: F.semi,
              fontSize: 13.5 * u,
              color: "#6C7283",
              includeFontPadding: false,
            }}
          >
            Price
          </Text>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 14 * u,
              color: "#6C7283",
              includeFontPadding: false,
            }}
          >
            {peso(subtotal)}
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 8 * u,
          }}
        >
          <Text
            style={{
              fontFamily: F.semi,
              fontSize: 13.5 * u,
              color: "#F396B0",
              includeFontPadding: false,
            }}
          >
            Discount applied
          </Text>
          <Text
            style={{
              fontFamily: F.semi,
              fontSize: 13.5 * u,
              color: "#F396B0",
              includeFontPadding: false,
            }}
          >
            {peso(discount)}
          </Text>
        </View>

        <View
          style={{
            height: 1,
            backgroundColor: "#D8CECC",
            marginVertical: 14 * u,
          }}
        />

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontFamily: F.semi,
              fontSize: 22 * u,
              color: COLORS.navy,
              includeFontPadding: false,
            }}
          >
            Total
          </Text>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 24 * u,
              color: COLORS.navy,
              includeFontPadding: false,
            }}
          >
            {peso(total)}
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            marginTop: 16 * u,
            opacity: empty ? 0.5 : 1,
          }}
        >
          <PillButton
            title="Complete Order"
            variant="navy"
            onPress={onComplete}
          />
        </View>
      </Card>
    </Page>
  );
}
