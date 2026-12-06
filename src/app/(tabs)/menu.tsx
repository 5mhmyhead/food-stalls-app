import {
  hydrateCatalog,
  itemCount,
  openScreen,
  useCatalog,
} from "@/catalogStore";
import { CategoryCard } from "@/components/CategoryIcon";
import {
  COLORS,
  Card,
  F,
  LabelBtn,
  Page,
  PillButton,
  Thumb,
  u,
} from "@/components/Ui";
import { openPayout } from "@/payoutStore";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function Menu() {
  const { products, categories, loading, syncError } = useCatalog();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    products[0]?.id ?? null,
  );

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
          style={{
            flex: 1,
            fontFamily: F.reg,
            fontSize: 12.5 * u,
            color: "#243759",
            paddingVertical: 0,
          }}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery("")} hitSlop={8}>
            <Ionicons name="close-circle" size={16 * u} color="#E8708C" />
          </TouchableOpacity>
        )}
      </View>

      {/* Action Pills */}
      <View style={{ flexDirection: "row", gap: 10 * u, marginTop: 12 * u }}>
        <PillButton
          title="Edit Categories"
          onPress={() => openScreen("categories")}
        />
        <PillButton
          title="Edit Products"
          variant="navy"
          onPress={() => openScreen("products")}
        />
      </View>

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

      {/* Product List */}
      <View style={{ marginTop: 14 * u, gap: 12 * u, paddingBottom: 90 * u }}>
        {shown.length === 0 && (
          <View style={{ alignItems: "center", marginTop: 20 * u, gap: 6 * u }}>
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

        {shown.map((p) => {
          const isSelected = p.id === selectedId;
          return (
            <TouchableOpacity
              key={p.id}
              activeOpacity={0.9}
              onPress={() => setSelectedId(p.id)}
            >
              <Card
                style={{
                  backgroundColor: "#EDE2DF",
                  padding: 12 * u,
                  borderRadius: 18 * u,
                  borderWidth: isSelected ? 1.5 : 0,
                  borderColor: isSelected ? "#E8708C" : "transparent",
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Thumb
                    width={144 * u}
                    height={90}
                    color={p.color}
                    source={p.image ? { uri: p.image } : undefined}
                  />
                  <View
                    style={{
                      flex: 1,
                      alignItems: "flex-end",
                      justifyContent: "space-between",
                      height: 88 * u,
                      paddingLeft: 10 * u,
                      paddingRight: 4 * u,
                      paddingVertical: 2 * u,
                    }}
                  >
                    <View style={{ alignItems: "flex-end" }}>
                      <Text
                        numberOfLines={1}
                        style={{
                          fontFamily: F.bold,
                          fontSize: 15.5 * u,
                          color: COLORS.navy,
                          includeFontPadding: false,
                        }}
                      >
                        {p.name}
                      </Text>
                      <Text
                        style={{
                          fontFamily: F.reg,
                          fontSize: 10.5 * u,
                          color: "#7C8190",
                          marginTop: 2 * u,
                          includeFontPadding: false,
                        }}
                      >
                        {p.category}
                      </Text>
                    </View>

                    <Text
                      style={{
                        fontFamily: F.bold,
                        fontSize: 21 * u,
                        color: COLORS.navy,
                        letterSpacing: -0.3,
                        includeFontPadding: false,
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: F.semi,
                          color: "#6C7283",
                        }}
                      >
                        ₱
                      </Text>
                      {p.price.toFixed(2)}
                    </Text>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          );
        })}
      </View>
    </Page>
  );
}
