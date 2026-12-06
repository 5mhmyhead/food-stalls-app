import { hydrateCatalog, itemCount, useCatalog } from "@/catalogStore";
import { CategoryCard } from "@/components/CategoryIcon";
import { COLORS, Card, F, FW, LabelBtn, Page, Thumb, u } from "@/components/Ui";
import { peso } from "@/data/products";
import { openManage } from "@/manageStore";
import { changeQty, selectProduct, useOrderState } from "@/orderStore";
import { openPayout } from "@/payoutStore";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const stepBtn = {
  height: 28 * u,
  width: 46 * u,
  borderRadius: 11 * u,
  backgroundColor: "#E86A8A",
  alignItems: "center" as const,
  justifyContent: "center" as const,
};

function OrderThumbStack({
  thumbs,
}: {
  thumbs: { image?: string; color: string }[];
}) {
  const list = thumbs.slice(0, 3);
  if (list.length === 0) return null;

  const w = 136 * u;
  const h = 64;
  const stepX = 6 * u;
  const stepY = 5 * u;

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
            borderWidth: list.length > 1 ? 1 : 0,
            borderColor: "rgba(255,255,255,0.65)",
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

export default function Orders() {
  const { products, categories, loading, syncError } = useCatalog();
  const { qty } = useOrderState();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const cardWidth = (FW - 44 * u - 12 * u) / 2;

  useEffect(() => {
    if (products.length === 0 && !loading) {
      void hydrateCatalog();
    }
  }, []);

  const q = query.trim().toLowerCase();
  const shown = products.filter((p) => {
    const matchesCategory =
      selectedCategory === "all" ||
      p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const orderedProducts = products.filter((p) => (qty[p.id] ?? 0) > 0);
  const totalItems = orderedProducts.reduce(
    (sum, p) => sum + (qty[p.id] ?? 0),
    0,
  );
  const totalPrice = orderedProducts.reduce(
    (sum, p) => sum + p.price * (qty[p.id] ?? 0),
    0,
  );

  return (
    <Page
      headerHeight={136}
      bubbles={[
        { size: 112, top: 8, left: 68 },
        { size: 185, top: -74, left: 176 },
        { size: 48, top: 82, left: 170 },
      ]}
      left={
        <LabelBtn
          title="Payout Order"
          icon="cart-outline"
          onPress={() => openPayout()}
        />
      }
      right={null}
    >
      {/* Manage Orders Button */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => openManage()}
        style={{
          backgroundColor: "#E86A8A",
          borderRadius: 999,
          height: 36 * u,
          alignItems: "center",
          justifyContent: "center",
          marginTop: 4 * u,
        }}
      >
        <Text
          style={{
            fontFamily: F.bold,
            fontSize: 12.5 * u,
            color: "#FFFFFF",
            includeFontPadding: false,
          }}
        >
          Manage Orders
        </Text>
      </TouchableOpacity>

      {/* Search Bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          height: 40 * u,
          backgroundColor: "#EFE5E3",
          borderWidth: 1.2,
          borderColor: "#E8708C",
          borderRadius: 12 * u,
          paddingHorizontal: 12 * u,
          marginTop: 12 * u,
        }}
      >
        <Ionicons name="search-outline" size={18 * u} color="#E8708C" />
        <View
          style={{
            width: 1,
            height: 22 * u,
            backgroundColor: "#E8708C",
            marginHorizontal: 10 * u,
          }}
        />
        <TextInput
          placeholder="search for a meal..."
          placeholderTextColor="#7A7F8E"
          value={query}
          onChangeText={setQuery}
          autoComplete="off"
          textContentType="none"
          importantForAutofill="no"
          autoCorrect={false}
          autoCapitalize="none"
          style={[
            {
              flex: 1,
              fontFamily: F.reg,
              fontSize: 12.5 * u,
              color: "#243759",
              paddingVertical: 0,
            },
            Platform.OS === "web" &&
              ({
                outlineStyle: "none",
                WebkitBoxShadow: "0 0 0 1000px #EFE5E3 inset",
                WebkitTextFillColor: "#243759",
              } as any),
          ]}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
            <Ionicons name="close-circle" size={16 * u} color="#E8708C" />
          </TouchableOpacity>
        )}
      </View>

      {/* Active Order Summary Card */}
      {orderedProducts.length > 0 ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => openPayout()}
          style={{ marginTop: 14 * u }}
        >
          <Card
            style={{
              padding: 12 * u,
              borderRadius: 18 * u,
              backgroundColor: "#EDE2DF",
              borderWidth: 1.5,
              borderColor: "#E8708C",
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8 * u,
              }}
            >
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 13.5 * u,
                  color: COLORS.navy,
                }}
              >
                Current Order ({totalItems}{" "}
                {totalItems === 1 ? "item" : "items"})
              </Text>
              <Text
                style={{
                  fontFamily: F.semi,
                  fontSize: 11 * u,
                  color: "#E86A8A",
                }}
              >
                Tap to Payout
              </Text>
            </View>

            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-end",
              }}
            >
              <OrderThumbStack
                thumbs={orderedProducts.slice(0, 3).map((p) => ({
                  image: p.image,
                  color: p.color,
                }))}
              />
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 22 * u,
                  color: COLORS.navy,
                }}
              >
                {peso(totalPrice)}
              </Text>
            </View>
          </Card>
        </TouchableOpacity>
      ) : null}

      {/* Horizontal Category Cards */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginTop: 14 * u, marginHorizontal: -22 * u }}
        contentContainerStyle={{ paddingHorizontal: 22 * u, gap: 11 * u }}
      >
        {categories.map((c) => {
          const isAll = c.id === "all";
          const isSelected = isAll
            ? selectedCategory === "all"
            : selectedCategory.toLowerCase() === c.name.toLowerCase();

          return (
            <CategoryCard
              key={c.id}
              category={c}
              count={itemCount(products, c)}
              selected={isSelected}
              onPress={() => setSelectedCategory(isAll ? "all" : c.name)}
            />
          );
        })}
      </ScrollView>

      {shown.length === 0 && (
        <View style={{ alignItems: "center", marginTop: 24 * u, gap: 6 * u }}>
          <Text
            style={{
              fontFamily: F.reg,
              fontSize: 13 * u,
              color: COLORS.navy,
              textAlign: "center",
            }}
          >
            {loading
              ? "Loading meals..."
              : q !== ""
                ? `No meals found for "${query.trim()}"`
                : "No meals in this category"}
          </Text>
          {syncError ? (
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 11 * u,
                color: "#E8708C",
                textAlign: "center",
              }}
            >
              {syncError}
            </Text>
          ) : null}
        </View>
      )}

      {/* 2-Column Product Grid */}
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 12 * u,
          marginTop: 14 * u,
          paddingBottom: 90 * u,
        }}
      >
        {shown.map((p) => {
          const soldOut = !p.available || p.stock <= 0;
          const n = soldOut ? 0 : (qty[p.id] ?? 0);
          const isSelected = !soldOut && n > 0;

          return (
            <Card
              key={p.id}
              style={{
                width: cardWidth,
                padding: 9 * u,
                borderRadius: 18 * u,
                backgroundColor: "#EDE2DF",
                borderWidth: isSelected ? 1.5 : 0,
                borderColor: isSelected ? "#E8708C" : "transparent",
              }}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => selectProduct(p.id)}
              >
                <View style={{ opacity: soldOut ? 0.45 : 1 }}>
                  <Thumb
                    width="100%"
                    height={86}
                    color={p.color}
                    source={p.image ? { uri: p.image } : undefined}
                  />
                </View>
                <View style={{ paddingHorizontal: 4 * u, paddingTop: 8 * u }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: F.title,
                      fontSize: 18.5 * u,
                      lineHeight: 22 * u,
                      color: COLORS.navy,
                      includeFontPadding: false,
                    }}
                  >
                    {p.name}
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
                    {p.category}
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "baseline",
                      gap: 6 * u,
                      marginTop: 4 * u,
                    }}
                  >
                    <Text
                      style={{
                        fontFamily: F.bold,
                        fontSize: 18.5 * u,
                        color: COLORS.navy,
                        includeFontPadding: false,
                      }}
                    >
                      {peso(p.price)}
                    </Text>
                    {p.old ? (
                      <Text
                        style={{
                          fontFamily: F.semi,
                          fontSize: 10 * u,
                          color: soldOut
                            ? "rgba(232, 112, 140, 0.55)"
                            : "#F396B0",
                          textDecorationLine: "line-through",
                          includeFontPadding: false,
                        }}
                      >
                        {peso(p.old)}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>

              {soldOut ? (
                <View
                  style={{
                    height: 34 * u,
                    backgroundColor: "#F5ECEA",
                    borderRadius: 11 * u,
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 8 * u,
                    marginBottom: 2 * u,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: F.bold,
                      fontSize: 15 * u,
                      color: "#5D6370",
                      includeFontPadding: false,
                    }}
                  >
                    Sold out
                  </Text>
                </View>
              ) : (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#F5ECEA",
                    borderRadius: 11 * u,
                    padding: 3 * u,
                    marginTop: 8 * u,
                    marginBottom: 2 * u,
                  }}
                >
                  {n > 0 ? (
                    <TouchableOpacity
                      style={stepBtn}
                      onPress={() => changeQty(p.id, -1)}
                    >
                      <Ionicons name="remove" size={16 * u} color="#FFFFFF" />
                    </TouchableOpacity>
                  ) : (
                    <View style={{ width: stepBtn.width }} />
                  )}

                  <Text
                    style={{
                      flex: 1,
                      fontFamily: F.bold,
                      fontSize: 13 * u,
                      color: COLORS.navy,
                      textAlign: "center",
                      includeFontPadding: false,
                    }}
                  >
                    {n}
                  </Text>

                  <TouchableOpacity
                    style={stepBtn}
                    onPress={() => changeQty(p.id, 1)}
                  >
                    <Ionicons name="add" size={16 * u} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )}
            </Card>
          );
        })}
      </View>
    </Page>
  );
}
