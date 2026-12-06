import { useCatalog } from "@/catalogStore";
import {
  COLORS,
  Card,
  F,
  Heading,
  IconBtn,
  Page,
  PillButton,
  Thumb,
  u,
} from "@/components/Ui";
import { peso } from "@/data/products";
import { changeQty, closeProduct, setQty, useOrderState } from "@/orderStore";
import { useSettings } from "@/settingsStore";
import { Text, TouchableOpacity, View } from "react-native";

const bubbles = [
  { size: 165, top: -40, left: 70 },
  { size: 36, top: 20, left: 255 },
  { size: 125, top: 68, left: 205 },
];

export default function ProductDetail() {
  const { selectedId, qty } = useOrderState();
  const { products } = useCatalog();
  const { threshold } = useSettings();
  const product = products.find((p) => p.id === selectedId);

  if (!product) return null;

  const n = qty[product.id] ?? 0;
  const low = product.available && product.stock <= threshold;

  const chips = [
    {
      value: !product.available ? "Sold out" : low ? "Low stock" : "Available",
      label: "Status",
    },
    { value: String(product.stock), label: "Stock" },
    { value: product.discount, label: "Discount" },
  ];

  return (
    <Page
      headerHeight={144}
      bubbles={bubbles}
      left={<IconBtn name="arrow-back" onPress={closeProduct} />}
      right={null}
    >
      <View
        style={{
          marginTop: 4 * u,
          borderRadius: 18 * u,
          overflow: "hidden",
        }}
      >
        <Thumb
          width="100%"
          height={165}
          color={product.color}
          source={product.image ? { uri: product.image } : undefined}
        />
      </View>

      <Card
        style={{
          marginTop: 14 * u,
          padding: 18 * u,
          borderRadius: 18 * u,
          backgroundColor: "#EDE2DF",
        }}
      >
        <Heading size={32}>{product.name}</Heading>
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 12.5 * u,
            color: "#6E7382",
            marginTop: 2 * u,
            includeFontPadding: false,
          }}
        >
          {product.category}
        </Text>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 14 * u,
          }}
        >
          <View>
            <Text
              style={{
                fontFamily: F.bold,
                fontSize: 27 * u,
                lineHeight: 32 * u,
                color: COLORS.navy,
                includeFontPadding: false,
              }}
            >
              {peso(product.price)}
            </Text>
            {product.old ? (
              <Text
                style={{
                  fontFamily: F.semi,
                  fontSize: 11 * u,
                  color: "#F396B0",
                  textDecorationLine: "line-through",
                  marginTop: 2 * u,
                  includeFontPadding: false,
                }}
              >
                {peso(product.old)}
              </Text>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: "#F6ECEA",
              borderRadius: 999,
              padding: 3 * u,
            }}
          >
            <TouchableOpacity
              onPress={() => changeQty(product.id, -1)}
              style={circleBtn}
              activeOpacity={0.85}
            >
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 19 * u,
                  lineHeight: 22 * u,
                  color: "#FFFFFF",
                  includeFontPadding: false,
                }}
              >
                -
              </Text>
            </TouchableOpacity>
            <View
              style={{
                minWidth: 38 * u,
                height: 34 * u,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 6 * u,
              }}
            >
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 14 * u,
                  color: COLORS.navy,
                  includeFontPadding: false,
                }}
              >
                {n}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => changeQty(product.id, 1)}
              style={circleBtn}
              activeOpacity={0.85}
            >
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 19 * u,
                  lineHeight: 22 * u,
                  color: "#FFFFFF",
                  includeFontPadding: false,
                }}
              >
                +
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Card>

      <Card
        style={{
          marginTop: 14 * u,
          padding: 18 * u,
          borderRadius: 18 * u,
          backgroundColor: "#EDE2DF",
          marginBottom: 90 * u,
        }}
      >
        <Text
          style={{
            fontFamily: F.bold,
            fontSize: 14.5 * u,
            color: COLORS.navy,
            includeFontPadding: false,
          }}
        >
          Description
        </Text>
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 11.5 * u,
            lineHeight: 17 * u,
            color: "#6E7382",
            marginTop: 6 * u,
            includeFontPadding: false,
          }}
        >
          {product.description}
        </Text>

        <View style={{ flexDirection: "row", gap: 10 * u, marginTop: 16 * u }}>
          {chips.map((c) => (
            <View
              key={c.label}
              style={{
                flex: 1,
                paddingVertical: 10 * u,
                paddingHorizontal: 6 * u,
                borderRadius: 16 * u,
                backgroundColor: "#F6ECEA",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: F.bold,
                  fontSize: 13.5 * u,
                  color: "#E8708C",
                  includeFontPadding: false,
                }}
              >
                {c.value}
              </Text>
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 10 * u,
                  color: COLORS.navy,
                  marginTop: 2 * u,
                  includeFontPadding: false,
                }}
              >
                {c.label}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: "row", marginTop: 16 * u }}>
          <PillButton
            title="Add to Order"
            onPress={() => {
              if (n === 0) setQty(product.id, 1);
              closeProduct();
            }}
          />
        </View>
        <View style={{ flexDirection: "row", marginTop: 10 * u }}>
          <PillButton
            title="Remove from Order"
            variant="navy"
            onPress={() => {
              setQty(product.id, 0);
              closeProduct();
            }}
          />
        </View>
      </Card>
    </Page>
  );
}

const circleBtn = {
  width: 34 * u,
  height: 34 * u,
  borderRadius: 17 * u,
  backgroundColor: "#E86A8A",
  alignItems: "center" as const,
  justifyContent: "center" as const,
};
