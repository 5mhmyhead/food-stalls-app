import { useCatalog } from "@/catalogStore";
import CategoryIcon from "@/components/CategoryIcon";
import { COLORS, Card, F, Heading, IconBtn, Page, u } from "@/components/Ui";
import { peso } from "@/data/products";
import {
  OrderStatus,
  closeManage,
  setOrderStatus,
  useManageState,
} from "@/manageStore";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const native = Platform.OS !== "web";
const tabs: OrderStatus[] = ["Pending", "Complete", "Cancelled"];
const PAD = 4 * u;

function formatOrderNumber(id: string) {
  return /^\d+$/.test(id) ? id.padStart(5, "0") : id;
}

type OrderThumbEntry = {
  image?: string | null;
  icon?: string;
  color?: string;
};

const PINK_HEXES = new Set([
  "#f397a8",
  "#f7b6c1",
  "#e8708c",
  "#f39bb0",
  "#ff6b9d",
  "#ff85a1",
  "#fbb1bd",
]);

function getEmptyTileBg(color?: string) {
  const trimmed = (color ?? "").trim();
  if (!trimmed || PINK_HEXES.has(trimmed.toLowerCase())) {
    return COLORS.cream;
  }
  return trimmed;
}

function OrderThumbStack({ thumbs }: { thumbs: OrderThumbEntry[] }) {
  const items = thumbs.slice(0, 3);

  if (items.length === 0) {
    return null;
  }

  const w = 136 * u;
  const h = 64 * u;
  const stepX = 8 * u;
  const stepY = 6 * u;

  const renderTile = (entry: OrderThumbEntry) => {
    const uri = entry.image?.trim();
    if (uri) {
      return (
        <Image
          source={{ uri }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
        />
      );
    }

    return (
      <View
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: getEmptyTileBg(entry.color),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CategoryIcon
          name={entry.icon || "utensils"}
          size={28 * u}
          color={COLORS.navy}
        />
      </View>
    );
  };

  if (items.length === 1) {
    return (
      <View
        style={{
          width: w,
          height: h,
          borderRadius: 12 * u,
          overflow: "hidden",
        }}
      >
        {renderTile(items[0])}
      </View>
    );
  }

  // Render back-to-front so index 0 (the first ordered item) sits on top in front
  const reversed = [...items].map((entry, idx) => ({ entry, idx })).reverse();

  return (
    <View
      style={{
        width: w + (items.length - 1) * stepX,
        height: h + (items.length - 1) * stepY,
        position: "relative",
      }}
    >
      {reversed.map(({ entry, idx }) => (
        <View
          key={idx}
          style={{
            position: "absolute",
            left: idx * stepX,
            bottom: idx * stepY,
            width: w,
            height: h,
            borderRadius: 12 * u,
            overflow: "hidden",
            borderWidth: 1.5,
            borderColor: "#EDE2DF",
          }}
        >
          {renderTile(entry)}
        </View>
      ))}
    </View>
  );
}

export default function ManageOrders() {
  const { orders } = useManageState();
  const { products, categories } = useCatalog();
  const productMap = new Map(products.map((p) => [p.id, p]));
  const productByName = new Map(
    products.map((p) => [p.name.trim().toLowerCase(), p]),
  );
  const categoryByName = new Map(
    categories.map((c) => [c.name.trim().toLowerCase(), c]),
  );
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const [tab, setTab] = useState<OrderStatus>("Pending");
  const [barWidth, setBarWidth] = useState(0);
  const pillX = useRef(new Animated.Value(0)).current;

  const tabWidth = barWidth > 0 ? (barWidth - PAD * 2) / tabs.length : 0;

  useEffect(() => {
    Animated.spring(pillX, {
      toValue: tabs.indexOf(tab) * tabWidth,
      damping: 16,
      stiffness: 170,
      mass: 0.9,
      useNativeDriver: native,
    }).start();
  }, [tab, tabWidth]);

  const shown = orders.filter((o) => o.status === tab);

  return (
    <Page
      headerHeight={144}
      bubbles={[
        { size: 165, top: -40, left: 70 },
        { size: 36, top: 20, left: 255 },
        { size: 125, top: 68, left: 205 },
      ]}
      left={<IconBtn name="arrow-back" onPress={closeManage} />}
      right={null}
    >
      <Card
        style={{
          backgroundColor: "#EDE2DF",
          paddingHorizontal: 18 * u,
          paddingVertical: 14 * u,
          borderRadius: 18 * u,
          marginTop: 4 * u,
        }}
      >
        <Heading size={32}>Order Page</Heading>
      </Card>

      <View
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        style={{
          flexDirection: "row",
          backgroundColor: "#EDE2DF",
          borderRadius: 999,
          padding: PAD,
          marginTop: 14 * u,
        }}
      >
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: PAD,
              top: PAD,
              width: tabWidth,
              height: 36 * u,
              borderRadius: 999,
              backgroundColor: "#E86A8A",
              transform: [{ translateX: pillX }],
            }}
          />
        ) : null}

        {tabs.map((t) => {
          const active = t === tab;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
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
                {t}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={{ gap: 14 * u, marginTop: 14 * u, paddingBottom: 90 * u }}>
        {shown.length === 0 && (
          <Text
            style={{
              fontFamily: F.reg,
              fontSize: 13 * u,
              color: COLORS.navy,
              textAlign: "center",
              marginTop: 24 * u,
            }}
          >
            No {tab.toLowerCase()} orders
          </Text>
        )}

        {shown.map((o) => {
          const rawItems = Array.isArray(o.items) ? o.items : [];

          const orderThumbs: OrderThumbEntry[] = rawItems
            .slice(0, 3)
            .map((item: any) => {
              const prod =
                productMap.get(item?.id) ??
                productMap.get(item?.productId) ??
                (typeof item?.name === "string"
                  ? productByName.get(item.name.trim().toLowerCase())
                  : undefined);

              const catName = String(
                item?.category ?? prod?.category ?? "",
              ).trim();
              const cat =
                categoryById.get(String(item?.categoryId ?? "")) ??
                categoryByName.get(catName.toLowerCase());

              return {
                image: item?.image ?? prod?.image,
                icon: cat?.icon || catName || "utensils",
                color: cat?.color ?? prod?.color,
              };
            });

          return (
            <Card
              key={o.id}
              style={{
                backgroundColor: "#EDE2DF",
                padding: 15 * u,
                borderRadius: 18 * u,
                borderWidth: 1.2,
                borderColor: "#F397A8",
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 * u }}>
                  <Text
                    style={{
                      fontFamily: F.bold,
                      fontSize: 19 * u,
                      color: COLORS.navy,
                      includeFontPadding: false,
                    }}
                  >
                    Order #{formatOrderNumber(o.id)}
                  </Text>
                  {o.mode ? (
                    <Text
                      style={{
                        fontFamily: F.semi,
                        fontSize: 10 * u,
                        color: "#E8708C",
                        marginTop: 2 * u,
                        includeFontPadding: false,
                      }}
                    >
                      {o.mode}
                    </Text>
                  ) : null}
                </View>

                <View style={{ alignItems: "flex-end" }}>
                  <Text
                    style={{
                      fontFamily: F.bold,
                      fontSize: 20 * u,
                      color: COLORS.navy,
                      includeFontPadding: false,
                    }}
                  >
                    {peso(o.price)}
                  </Text>
                  <Text
                    style={{
                      fontFamily: F.reg,
                      fontSize: 10 * u,
                      color: "#6E7382",
                      marginTop: 2 * u,
                      includeFontPadding: false,
                    }}
                  >
                    {o.date}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                  marginTop: 12 * u,
                }}
              >
                <OrderThumbStack thumbs={orderThumbs} />

                {o.status === "Pending" ? (
                  <View style={{ flexDirection: "row", gap: 10 * u }}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => setOrderStatus(o.id, "Cancelled")}
                      style={[actionBtn, { backgroundColor: "#556278" }]}
                    >
                      <Ionicons name="close" size={22 * u} color="#F7ECE9" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => setOrderStatus(o.id, "Complete")}
                      style={[actionBtn, { backgroundColor: "#F396A8" }]}
                    >
                      <Ionicons
                        name="checkmark"
                        size={22 * u}
                        color="#F7ECE9"
                      />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text
                    style={{
                      fontFamily: F.bold,
                      fontSize: 14 * u,
                      color:
                        o.status === "Complete" ? COLORS.purple : "#E8708C",
                      includeFontPadding: false,
                    }}
                  >
                    {o.status === "Complete" ? "Completed" : "Cancelled"}
                  </Text>
                )}
              </View>
            </Card>
          );
        })}
      </View>
    </Page>
  );
}

const actionBtn = {
  width: 46 * u,
  height: 46 * u,
  borderRadius: 14 * u,
  alignItems: "center" as const,
  justifyContent: "center" as const,
};
