import CancelledIcon from "@/assets/icons/cancelled.svg";
import CompleteIcon from "@/assets/icons/complete.svg";
import HourglassIcon from "@/assets/icons/hourglass.svg";
import { useCatalog } from "@/catalogStore";
import {
  COLORS,
  Card,
  F,
  Page,
  Thumb,
  TintedIcon,
  u,
  type SvgIcon,
} from "@/components/Ui";
import { peso } from "@/data/products";
import { lastSyncError } from "@/lib/dbSync";
import { OrderStatus, hydrateOrders, useManageState } from "@/manageStore";
import { openOrderDetails } from "@/orderDetailsStore";
import { useEffect } from "react";
import { Text, TouchableOpacity, View } from "react-native";

const look: Record<
  OrderStatus,
  {
    label: string;
    color: string;
    tint: string;
    Icon: SvgIcon;
  }
> = {
  Pending: {
    label: "Pending",
    color: "#F397A8",
    tint: "#F7B6C1",
    Icon: HourglassIcon,
  },
  Cancelled: {
    label: "Cancelled",
    color: "#E8708C",
    tint: "#F39BB0",
    Icon: CancelledIcon,
  },
  Complete: {
    label: "Completed",
    color: "#A99BD1",
    tint: "#C2B6E2",
    Icon: CompleteIcon,
  },
};

function formatOrderNumber(id: string) {
  return /^\d+$/.test(id) ? id.padStart(5, "0") : id;
}

function OrderThumbStack({
  thumbs,
  fallbackColor,
}: {
  thumbs: { image?: string; color: string }[];
  fallbackColor: string;
}) {
  const list =
    thumbs.length > 0 ? thumbs.slice(0, 3) : [{ color: fallbackColor }];
  const w = 136 * u;
  const h = 64;
  const stepX = 9 * u;
  const stepY = 7 * u;

  const reversed = [...list].map((item, idx) => ({ item, idx })).reverse();

  return (
    <View
      style={{
        width: w + (list.length - 1) * stepX,
        height: h * u + (list.length - 1) * stepY,
        position: "relative",
      }}
    >
      {reversed.map(({ item, idx }) => (
        <View
          key={idx}
          style={{
            position: "absolute",
            left: idx * stepX,
            bottom: idx * stepY,
            borderRadius: 12 * u,
            overflow: "hidden",
            borderWidth: list.length > 1 ? 1.5 : 0,
            borderColor: "#EDE2DF",
          }}
        >
          <Thumb
            width={w}
            height={h}
            color={item.color}
            source={item.image ? { uri: item.image } : undefined}
          />
        </View>
      ))}
    </View>
  );
}

export default function History() {
  const { orders } = useManageState();
  const { products } = useCatalog();
  const productMap = new Map(products.map((p) => [p.id, p]));

  useEffect(() => {
    if (orders.length === 0) {
      void hydrateOrders();
    }
  }, []);

  return (
    <Page
      headerHeight={144}
      bubbles={[
        { size: 155, top: -35, left: 36 },
        { size: 42, top: 96, left: 192 },
        { size: 118, top: 48, left: 256 },
      ]}
      right={null}
    >
      {orders.length === 0 ? (
        <View style={{ alignItems: "center", marginTop: 40 * u, gap: 6 * u }}>
          <Text
            style={{
              fontFamily: F.reg,
              fontSize: 13 * u,
              color: COLORS.navy,
              textAlign: "center",
            }}
          >
            No orders available
          </Text>
          {lastSyncError ? (
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 11 * u,
                color: "#E8708C",
                textAlign: "center",
              }}
            >
              {lastSyncError}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: 14 * u, marginTop: 4 * u, paddingBottom: 90 * u }}>
        {orders.map((o) => {
          const s = look[o.status];

          const firstThreeThumbs = (o.items ?? []).slice(0, 3).map((item) => {
            const prod = productMap.get(item.id);
            return {
              image: (item as any).image ?? prod?.image,
              color: prod?.color ?? o.color,
            };
          });

          return (
            <TouchableOpacity
              key={o.id}
              activeOpacity={0.85}
              onPress={() => openOrderDetails(o.id)}
            >
              <Card
                style={{
                  backgroundColor: "#EDE2DF",
                  padding: 15 * u,
                  borderRadius: 18 * u,
                  borderWidth: 1.2,
                  borderColor: s.color,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 11 * u,
                    }}
                  >
                    <View
                      style={{
                        width: 38 * u,
                        height: 38 * u,
                        borderRadius: 19 * u,
                        backgroundColor: s.tint,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <TintedIcon
                        Icon={s.Icon}
                        width={18 * u}
                        height={18 * u}
                        color={COLORS.navy}
                      />
                    </View>
                    <View>
                      <Text
                        style={{
                          fontFamily: F.bold,
                          fontSize: 15 * u,
                          color: COLORS.navy,
                          includeFontPadding: false,
                        }}
                      >
                        Order #{formatOrderNumber(o.id)}
                      </Text>
                      <Text
                        style={{
                          fontFamily: F.reg,
                          fontSize: 10.5 * u,
                          color: "#6E7382",
                          marginTop: 2 * u,
                          includeFontPadding: false,
                        }}
                      >
                        {o.date}
                      </Text>
                    </View>
                  </View>

                  <View style={{ alignItems: "flex-end" }}>
                    <Text
                      style={{
                        fontFamily: F.bold,
                        fontSize: 14.5 * u,
                        color: s.color,
                        includeFontPadding: false,
                      }}
                    >
                      {s.label}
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
                      Status
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    marginTop: 14 * u,
                  }}
                >
                  <OrderThumbStack
                    thumbs={firstThreeThumbs}
                    fallbackColor={o.color}
                  />
                  <Text
                    style={{
                      fontFamily: F.bold,
                      fontSize: 22 * u,
                      color: COLORS.navy,
                      includeFontPadding: false,
                    }}
                  >
                    {peso(o.price)}
                  </Text>
                </View>
              </Card>
            </TouchableOpacity>
          );
        })}
      </View>
    </Page>
  );
}
