import { COLORS, Card, F, Heading, IconBtn, Page, u } from "@/components/Ui";
import { peso } from "@/data/products";
import { useManageState } from "@/manageStore";
import { closeOrderDetails, useOrderDetailsState } from "@/orderDetailsStore";
import { useRef } from "react";
import { Text, View } from "react-native";

const bubbles = [
  { size: 165, top: -40, left: 70 },
  { size: 36, top: 20, left: 255 },
  { size: 125, top: 68, left: 205 },
];

export default function OrderDetailsScreen() {
  const { orderId } = useOrderDetailsState();
  const { orders } = useManageState();

  const lastOrderIdRef = useRef<string | number | null>(orderId);
  if (orderId !== null) {
    lastOrderIdRef.current = orderId;
  }

  const activeOrderId = orderId ?? lastOrderIdRef.current;
  const foundOrder = orders.find((o) => String(o.id) === String(activeOrderId));

  const order = foundOrder as
    | (typeof foundOrder & {
        cashier?: string;
        type?: string;
        mode?: string;
        subtotal?: number;
        discount?: number;
        total?: number;
      })
    | undefined;

  if (!order) {
    return (
      <Page
        headerHeight={144}
        bubbles={bubbles}
        left={<IconBtn name="arrow-back" onPress={closeOrderDetails} />}
        right={null}
      >
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 13 * u,
            color: COLORS.navy,
            textAlign: "center",
            marginTop: 40 * u,
          }}
        >
          Order not found
        </Text>
      </Page>
    );
  }

  const orderType = order.type ?? order.mode ?? "Delivery";
  const statusColor =
    order.status === "Complete"
      ? "#A99BD1"
      : order.status === "Cancelled"
        ? "#E8708C"
        : "#F397A8";

  return (
    <Page
      headerHeight={144}
      bubbles={bubbles}
      left={<IconBtn name="arrow-back" onPress={closeOrderDetails} />}
      right={null}
    >
      {/* Top Meta Card: Order ID, Order Date, Cashier */}
      <Card
        style={{
          backgroundColor: "#EDE2DF",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingVertical: 16 * u,
          paddingHorizontal: 20 * u,
          borderRadius: 18 * u,
          marginTop: 4 * u,
        }}
      >
        <View style={{ alignItems: "flex-start" }}>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 13.5 * u,
              color: COLORS.navy,
              includeFontPadding: false,
            }}
          >
            Order ID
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
            #{order.id}
          </Text>
        </View>

        <View style={{ alignItems: "center" }}>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 13.5 * u,
              color: COLORS.navy,
              includeFontPadding: false,
            }}
          >
            Order Date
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
            {order.date}
          </Text>
        </View>

        <View style={{ alignItems: "flex-end" }}>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 13.5 * u,
              color: COLORS.navy,
              includeFontPadding: false,
            }}
          >
            Cashier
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
            {order.cashier ?? "Staff"}
          </Text>
        </View>
      </Card>

      {/* Status & Type Cards */}
      <View
        style={{
          flexDirection: "row",
          gap: 12 * u,
          marginTop: 12 * u,
        }}
      >
        <Card
          style={{
            flex: 1,
            backgroundColor: "#EDE2DF",
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 14 * u,
            borderRadius: 18 * u,
          }}
        >
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 14.5 * u,
              color: statusColor,
              includeFontPadding: false,
            }}
          >
            {order.status}
          </Text>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 10.5 * u,
              color: COLORS.navy,
              marginTop: 2 * u,
              includeFontPadding: false,
            }}
          >
            Status
          </Text>
        </Card>

        <Card
          style={{
            flex: 1,
            backgroundColor: "#EDE2DF",
            alignItems: "center",
            justifyContent: "center",
            paddingVertical: 14 * u,
            borderRadius: 18 * u,
          }}
        >
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 14.5 * u,
              color: "#E8708C",
              includeFontPadding: false,
            }}
          >
            {orderType}
          </Text>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 10.5 * u,
              color: COLORS.navy,
              marginTop: 2 * u,
              includeFontPadding: false,
            }}
          >
            Type
          </Text>
        </Card>
      </View>

      {/* Order Details Section */}
      <View style={{ marginTop: 20 * u, marginBottom: 10 * u }}>
        <Heading size={24}>Order Details</Heading>
      </View>

      <View style={{ gap: 11 * u }}>
        {order.items?.map((item: any) => (
          <Card
            key={item.id}
            style={{
              backgroundColor: "#EDE2DF",
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 14 * u,
              paddingHorizontal: 16 * u,
              borderRadius: 18 * u,
              gap: 12 * u,
            }}
          >
            {/* Quantity Circle Badge */}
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
                {`${item.qty}x`}
              </Text>
            </View>

            {/* Product Name & Category */}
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
                {item.name}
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
                {item.category}
              </Text>
            </View>

            {/* Price & Optional Discounted Original Price */}
            <View style={{ alignItems: "flex-end" }}>
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 19 * u,
                  color: COLORS.navy,
                  includeFontPadding: false,
                }}
              >
                {peso(item.price)}
              </Text>
              {item.originalPrice !== undefined ? (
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
                  {peso(item.originalPrice)}
                </Text>
              ) : null}
            </View>
          </Card>
        ))}
      </View>

      {/* Summary Section */}
      <View style={{ marginTop: 20 * u, marginBottom: 10 * u }}>
        <Heading size={24}>Summary</Heading>
      </View>

      <Card
        style={{
          backgroundColor: "#EDE2DF",
          padding: 18 * u,
          borderRadius: 18 * u,
          marginBottom: 90 * u,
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
            {peso(order.subtotal ?? order.price)}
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
            {peso(order.discount ?? 0)}
          </Text>
        </View>

        {/* Horizontal Divider */}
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
            {peso(order.total ?? order.price)}
          </Text>
        </View>
      </Card>
    </Page>
  );
}
