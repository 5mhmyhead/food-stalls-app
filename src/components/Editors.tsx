import AddImageIcon from "@/assets/icons/add-image.svg";
import {
  deleteCategory,
  deleteProduct,
  goBack,
  itemCount,
  openScreen,
  saveCategory,
  saveProduct,
  useCatalog,
} from "@/catalogStore";
import CategoryIcon from "@/components/CategoryIcon";
import {
  COLORS,
  Card,
  F,
  FW,
  Heading,
  IconBtn,
  Page,
  PillButton,
  Thumb,
  TintedIcon,
  u,
} from "@/components/Ui";
import { Product, peso } from "@/data/products";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type CatalogCategory = ReturnType<typeof useCatalog>["categories"][number];

const bubbles = [
  { size: 130, top: -65, left: 100 },
  { size: 55, top: 30, left: 215 },
];

const editItemBubbles = [
  { size: 145, top: -45, left: 72 },
  { size: 95, top: 45, left: 182 },
  { size: 28, top: 8, left: 224 },
];

const ICONS = [
  "croissant",
  "utensils",
  "knife",
  "cups",
  "burgers",
  "bbq",
  "coffee",
  "bowl",
  "fish",
  "crescent",
];

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const DELETE_REVEAL_WIDTH = 56 * u;

function PlaceholderInput({
  value,
  placeholder,
  onChangeText,
  multiline,
  numeric,
}: {
  value: string;
  placeholder: string;
  onChangeText: (t: string) => void;
  multiline?: boolean;
  numeric?: boolean;
}) {
  return (
    <TextInput
      value={value}
      placeholder={placeholder}
      placeholderTextColor="#5C6475"
      onChangeText={onChangeText}
      multiline={multiline}
      keyboardType={numeric ? "decimal-pad" : "default"}
      autoComplete="off"
      textContentType="none"
      importantForAutofill="no"
      selectionColor="#E8708C"
      style={[
        {
          backgroundColor: COLORS.card,
          borderRadius: (multiline ? 14 : 10) * u,
          height: (multiline ? 96 : 38) * u,
          paddingHorizontal: 14 * u,
          paddingTop: multiline ? 12 * u : 0,
          paddingBottom: 0,
          textAlignVertical: multiline ? "top" : "center",
          fontFamily: F.reg,
          fontSize: 12 * u,
          color: COLORS.navy,
        },
        Platform.OS === "web" &&
          ({
            outlineStyle: "none",
            WebkitBoxShadow: `0 0 0 1000px ${COLORS.card} inset`,
            WebkitTextFillColor: COLORS.navy,
          } as any),
      ]}
    />
  );
}

function FieldLabel({ label }: { label: string }) {
  return (
    <Text
      style={{
        fontFamily: F.bold,
        fontSize: 13 * u,
        color: COLORS.navy,
        marginBottom: 6 * u,
      }}
    >
      {label}
    </Text>
  );
}

function SwipeableProductRow({
  product: p,
  onEdit,
  onDelete,
}: {
  product: Product;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);
  const [active, setActive] = useState(false);

  const snapTo = (target: number) => {
    const open = target < 0;
    isOpen.current = open;
    setActive(open);
    Animated.spring(translateX, {
      toValue: target,
      useNativeDriver: true,
      friction: 8,
      tension: 80,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
      onPanResponderGrant: () => setActive(true),
      onPanResponderMove: (_, g) => {
        const base = isOpen.current ? -DELETE_REVEAL_WIDTH : 0;
        const next = Math.min(
          0,
          Math.max(-(DELETE_REVEAL_WIDTH + 12 * u), base + g.dx),
        );
        translateX.setValue(next);
      },
      onPanResponderRelease: (_, g) => {
        const base = isOpen.current ? -DELETE_REVEAL_WIDTH : 0;
        const current = base + g.dx;
        if (current < -DELETE_REVEAL_WIDTH * 0.45) {
          snapTo(-DELETE_REVEAL_WIDTH);
        } else {
          snapTo(0);
        }
      },
      onPanResponderTerminate: () => {
        snapTo(isOpen.current ? -DELETE_REVEAL_WIDTH : 0);
      },
    }),
  ).current;

  const hasDiscount = p.old > p.price;

  return (
    <View
      style={{
        position: "relative",
        borderRadius: 18 * u,
        overflow: "hidden",
        backgroundColor: COLORS.pink,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          snapTo(0);
          onDelete();
        }}
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          right: 0,
          width: DELETE_REVEAL_WIDTH,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="trash-outline" size={20 * u} color="#FFFFFF" />
      </TouchableOpacity>

      <Animated.View
        {...panResponder.panHandlers}
        style={{ transform: [{ translateX }] }}
      >
        <Card
          selected={active}
          style={{
            padding: 12 * u,
            borderRadius: 18 * u,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12 * u,
            }}
          >
            <Thumb
              width={132 * u}
              height={88}
              color={p.color}
              source={p.image ? { uri: p.image } : undefined}
            />

            <View style={{ flex: 1, alignItems: "flex-end" }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: F.semi,
                  fontSize: 16 * u,
                  lineHeight: 20 * u,
                  color: COLORS.navy,
                }}
              >
                {p.name}
              </Text>

              <Text
                numberOfLines={1}
                style={{
                  fontFamily: F.reg,
                  fontSize: 11.5 * u,
                  lineHeight: 15 * u,
                  color: COLORS.navy,
                  marginTop: 2 * u,
                }}
              >
                {p.category}
              </Text>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 4 * u,
                  marginTop: 2 * u,
                }}
              >
                <Text
                  style={{
                    fontFamily: F.semi,
                    fontSize: 11.5 * u,
                    lineHeight: 15 * u,
                    color: COLORS.navy,
                  }}
                >
                  {peso(p.price)}
                </Text>
                {hasDiscount ? (
                  <Text
                    style={{
                      fontFamily: F.semi,
                      fontSize: 11 * u,
                      lineHeight: 15 * u,
                      color: COLORS.pink,
                    }}
                  >
                    ({p.discount} off)
                  </Text>
                ) : null}
              </View>

              <View style={{ width: 145 * u, marginTop: 10 * u }}>
                <PillButton
                  title="Edit Product"
                  onPress={() => {
                    if (isOpen.current) {
                      snapTo(0);
                      return;
                    }
                    onEdit();
                  }}
                />
              </View>
            </View>
          </View>
        </Card>
      </Animated.View>
    </View>
  );
}

function SwipeableCategoryRow({
  category: c,
  count,
  canDelete,
  onPress,
  onDelete,
  onBlockedSwipe,
}: {
  category: CatalogCategory;
  count: number;
  canDelete: boolean;
  onPress?: () => void;
  onDelete: () => void;
  onBlockedSwipe: () => void;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);
  const triggeredBlocked = useRef(false);
  const [active, setActive] = useState(false);

  const snapTo = (target: number) => {
    const open = target < 0;
    isOpen.current = open;
    setActive(open);
    Animated.spring(translateX, {
      toValue: target,
      useNativeDriver: true,
      friction: 8,
      tension: 80,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
      onPanResponderGrant: () => {
        triggeredBlocked.current = false;
        if (canDelete) setActive(true);
      },
      onPanResponderMove: (_, g) => {
        if (canDelete) {
          const base = isOpen.current ? -DELETE_REVEAL_WIDTH : 0;
          const next = Math.min(
            0,
            Math.max(-(DELETE_REVEAL_WIDTH + 12 * u), base + g.dx),
          );
          translateX.setValue(next);
          return;
        }
        const resisted = Math.min(0, Math.max(-18 * u, g.dx * 0.35));
        translateX.setValue(resisted);
        if (!triggeredBlocked.current && g.dx < -14 * u) {
          triggeredBlocked.current = true;
          onBlockedSwipe();
        }
      },
      onPanResponderRelease: (_, g) => {
        if (canDelete) {
          const base = isOpen.current ? -DELETE_REVEAL_WIDTH : 0;
          const current = base + g.dx;
          if (current < -DELETE_REVEAL_WIDTH * 0.45) {
            snapTo(-DELETE_REVEAL_WIDTH);
          } else {
            snapTo(0);
          }
          return;
        }
        if (!triggeredBlocked.current && g.dx < -10 * u) {
          onBlockedSwipe();
        }
        snapTo(0);
      },
      onPanResponderTerminate: () => {
        snapTo(canDelete && isOpen.current ? -DELETE_REVEAL_WIDTH : 0);
      },
    }),
  ).current;

  const cardContent = (
    <Card
      selected={active}
      style={{
        padding: 12 * u,
        borderRadius: 18 * u,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12 * u,
        }}
      >
        <View
          style={{
            width: 46 * u,
            height: 46 * u,
            borderRadius: 23 * u,
            backgroundColor: c.color,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CategoryIcon name={c.icon} size={26 * u} color={COLORS.navy} />
        </View>
        <View>
          <Text
            style={{
              fontFamily: F.semi,
              fontSize: 13 * u,
              color: COLORS.navy,
            }}
          >
            {c.name}
          </Text>
          <Text
            style={{
              fontFamily: F.reg,
              fontSize: 9 * u,
              color: COLORS.navy,
            }}
          >
            {`${count} ${count === 1 ? "item" : "items"}`}
          </Text>
        </View>
      </View>
    </Card>
  );

  if (!canDelete) {
    return (
      <Animated.View
        {...panResponder.panHandlers}
        style={{ transform: [{ translateX }] }}
      >
        {onPress ? (
          <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
            {cardContent}
          </TouchableOpacity>
        ) : (
          cardContent
        )}
      </Animated.View>
    );
  }

  return (
    <View
      style={{
        position: "relative",
        borderRadius: 18 * u,
        overflow: "hidden",
        backgroundColor: COLORS.pink,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => {
          snapTo(0);
          onDelete();
        }}
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          right: 0,
          width: DELETE_REVEAL_WIDTH,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="trash-outline" size={20 * u} color="#FFFFFF" />
      </TouchableOpacity>

      <Animated.View
        {...panResponder.panHandlers}
        style={{ transform: [{ translateX }] }}
      >
        {onPress ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              if (isOpen.current) {
                snapTo(0);
                return;
              }
              onPress();
            }}
          >
            {cardContent}
          </TouchableOpacity>
        ) : (
          cardContent
        )}
      </Animated.View>
    </View>
  );
}

function BlockedCategoryNotice({
  text,
  shakeKey,
}: {
  text: string;
  shakeKey: number;
}) {
  const shakeX = useRef(new Animated.Value(0)).current;
  const [pinkActive, setPinkActive] = useState(false);

  useEffect(() => {
    if (shakeKey === 0) return;
    setPinkActive(true);
    shakeX.setValue(0);
    const anim = Animated.sequence([
      Animated.timing(shakeX, {
        toValue: -7 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: 7 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: -5 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: 5 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(shakeX, {
        toValue: 0,
        duration: 55,
        useNativeDriver: true,
      }),
    ]);
    anim.start(({ finished }) => {
      if (finished) setPinkActive(false);
    });
    return () => anim.stop();
  }, [shakeKey, shakeX]);

  return (
    <Animated.Text
      style={{
        fontFamily: pinkActive ? F.semi : F.reg,
        fontSize: 10.5 * u,
        color: pinkActive ? COLORS.pink : COLORS.navy,
        marginTop: 5 * u,
        marginLeft: 6 * u,
        transform: [{ translateX: shakeX }],
      }}
    >
      {text}
    </Animated.Text>
  );
}

export function EditProducts() {
  const { products } = useCatalog();

  return (
    <Page
      headerHeight={100}
      bubbles={bubbles}
      left={<IconBtn name="arrow-back" onPress={goBack} />}
    >
      <Card style={{ padding: 16 * u }}>
        <Heading size={30}>Edit Products</Heading>
        <View style={{ flexDirection: "row", marginTop: 12 * u }}>
          <PillButton
            title="Create New Product"
            onPress={() => openScreen("item", null)}
          />
        </View>
      </Card>

      <View style={{ gap: 12 * u, marginTop: 16 * u, paddingBottom: 24 * u }}>
        {products.map((p) => (
          <SwipeableProductRow
            key={p.id}
            product={p}
            onEdit={() => openScreen("item", p.id)}
            onDelete={() => void deleteProduct(p.id)}
          />
        ))}
      </View>
    </Page>
  );
}

export function EditCategories() {
  const { products, categories } = useCatalog();
  const [blockedCategoryId, setBlockedCategoryId] = useState<string | null>(
    null,
  );
  const [shakeCount, setShakeCount] = useState(0);
  const blockedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerBlockedNotice = (categoryId: string) => {
    setBlockedCategoryId(categoryId);
    setShakeCount((n) => n + 1);
    if (blockedTimer.current) clearTimeout(blockedTimer.current);
    blockedTimer.current = setTimeout(() => {
      setBlockedCategoryId((prev) => (prev === categoryId ? null : prev));
    }, 1200);
  };

  useEffect(() => {
    return () => {
      if (blockedTimer.current) clearTimeout(blockedTimer.current);
    };
  }, []);

  return (
    <Page
      headerHeight={100}
      bubbles={bubbles}
      left={<IconBtn name="arrow-back" onPress={goBack} />}
    >
      <Card style={{ padding: 16 * u }}>
        <Heading size={30}>Edit Categories</Heading>
        <View style={{ flexDirection: "row", marginTop: 12 * u }}>
          <PillButton
            title="Create New Category"
            onPress={() => openScreen("category", null)}
          />
        </View>
      </Card>

      <View style={{ gap: 12 * u, marginTop: 16 * u }}>
        {categories.map((c) => {
          const count = itemCount(products, c);
          const isAll = c.id === "all";
          const canDelete = !isAll && count === 0;
          const showBlockedHint = blockedCategoryId === c.id;

          return (
            <View key={c.id}>
              <SwipeableCategoryRow
                category={c}
                count={count}
                canDelete={canDelete}
                onPress={isAll ? undefined : () => openScreen("category", c.id)}
                onDelete={() => void deleteCategory(c.id)}
                onBlockedSwipe={() => triggerBlockedNotice(c.id)}
              />
              {showBlockedHint ? (
                <BlockedCategoryNotice
                  shakeKey={shakeCount}
                  text={
                    isAll
                      ? "Default category cannot be deleted."
                      : `This category has ${count} ${count === 1 ? "item" : "items"}. Remove them before deleting.`
                  }
                />
              ) : null}
            </View>
          );
        })}
      </View>
    </Page>
  );
}

export function EditItem() {
  const { products, categories, editingId } = useCatalog();
  const existing = products.find((p) => p.id === editingId);
  const choices = categories;

  const initialBasePrice = existing
    ? String(existing.old > existing.price ? existing.old : existing.price)
    : "";
  const initialDiscountPrice =
    existing && existing.old > existing.price ? String(existing.price) : "";

  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [category, setCategory] = useState(
    existing?.category ?? choices[0]?.name ?? "All Meals",
  );
  const [price, setPrice] = useState(initialBasePrice);
  const [discountPrice, setDiscountPrice] = useState(initialDiscountPrice);
  const [stock, setStock] = useState(existing ? String(existing.stock) : "");
  const [image, setImage] = useState<string | undefined>(existing?.image);
  const [imageMessage, setImageMessage] = useState("");

  const basePriceNum = parseFloat(price);
  const parsedDiscountNum = parseFloat(discountPrice);
  const hasValidDiscount =
    discountPrice.trim().length > 0 &&
    !isNaN(parsedDiscountNum) &&
    parsedDiscountNum > 0 &&
    !isNaN(basePriceNum) &&
    parsedDiscountNum < basePriceNum;

  const discountInvalid =
    discountPrice.trim().length > 0 &&
    (isNaN(parsedDiscountNum) ||
      parsedDiscountNum < 0 ||
      (!isNaN(basePriceNum) && parsedDiscountNum >= basePriceNum));

  const stockNum = parseInt(stock || "0", 10);
  const valid =
    name.trim().length > 0 &&
    !isNaN(basePriceNum) &&
    basePriceNum >= 0 &&
    !isNaN(stockNum) &&
    !discountInvalid;

  const discountPercent = hasValidDiscount
    ? Math.round(((basePriceNum - parsedDiscountNum) / basePriceNum) * 100)
    : 0;

  const pickImage = async () => {
    setImageMessage("");
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_IMAGE_BYTES) {
      setImageMessage("That image is over 2MB. Pick a smaller one.");
      return;
    }
    setImage(asset.uri);
  };

  const onSave = () => {
    if (!valid) return;
    void saveProduct({
      id: existing ? existing.id : null,
      name: name.trim(),
      description: description.trim(),
      category,
      price: hasValidDiscount ? parsedDiscountNum : basePriceNum,
      old: hasValidDiscount ? basePriceNum : 0,
      stock: stockNum,
      image,
    });
  };

  return (
    <Page
      headerHeight={144}
      bubbles={editItemBubbles}
      left={<IconBtn name="arrow-back" onPress={goBack} />}
      right={null}
    >
      {/* Upload Box */}
      <TouchableOpacity activeOpacity={0.85} onPress={pickImage}>
        <Card
          style={{
            height: 190 * u,
            borderRadius: 20 * u,
            backgroundColor: COLORS.card,
            padding: 0,
            overflow: "hidden",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {image ? (
            <Image
              source={{ uri: image }}
              style={{ width: "100%", height: "100%" }}
              resizeMode="cover"
            />
          ) : (
            <>
              <TintedIcon
                Icon={AddImageIcon}
                width={34 * u}
                height={34 * u}
                color={COLORS.navy}
              />
              <Text
                style={{
                  fontFamily: F.bold,
                  fontSize: 12.5 * u,
                  color: COLORS.navy,
                  marginTop: 10 * u,
                }}
              >
                Upload Files
              </Text>
              <Text
                style={{
                  fontFamily: F.reg,
                  fontSize: 9.5 * u,
                  color: "#5C6475",
                  marginTop: 2 * u,
                }}
              >
                (maximum file upload size of 2MB)
              </Text>
            </>
          )}
        </Card>
      </TouchableOpacity>

      {image ? (
        <View style={{ flexDirection: "row", gap: 16 * u, marginTop: 8 * u }}>
          <TouchableOpacity activeOpacity={0.85} onPress={pickImage}>
            <Text
              style={{
                fontFamily: F.semi,
                fontSize: 11 * u,
                color: COLORS.pink,
              }}
            >
              Change image
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setImage(undefined)}
          >
            <Text
              style={{
                fontFamily: F.semi,
                fontSize: 11 * u,
                color: COLORS.navy,
              }}
            >
              Remove image
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {imageMessage ? (
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 11 * u,
            color: COLORS.pink,
            marginTop: 8 * u,
          }}
        >
          {imageMessage}
        </Text>
      ) : null}

      {/* Product Details Section */}
      <View style={{ marginTop: 22 * u, marginBottom: 10 * u }}>
        <Heading size={32}>Product Details</Heading>
      </View>

      <View style={{ gap: 10 * u }}>
        <PlaceholderInput
          value={name}
          placeholder="Product Name"
          onChangeText={setName}
        />

        <PlaceholderInput
          value={description}
          placeholder="Product Description (optional)"
          onChangeText={setDescription}
          multiline
        />
      </View>

      {/* Category Cards */}
      <View style={{ marginTop: 18 * u }}>
        <FieldLabel label="Category" />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -22 * u }}
          contentContainerStyle={{ paddingHorizontal: 22 * u, gap: 10 * u }}
        >
          {choices.map((c) => {
            const selected = c.name === category;
            return (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.85}
                onPress={() => setCategory(c.name)}
              >
                <View
                  style={{
                    width: 130 * u,
                    height: 88 * u,
                    borderRadius: 16 * u,
                    backgroundColor: COLORS.card,
                    borderWidth: selected ? 1.2 : 0,
                    borderColor: selected ? "#E8708C" : "transparent",
                    paddingHorizontal: 12 * u,
                    paddingVertical: 10 * u,
                    justifyContent: "space-between",
                  }}
                >
                  <CategoryIcon
                    name={c.icon}
                    size={22 * u}
                    color={COLORS.navy}
                  />
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: F.title,
                      fontSize: 19 * u,
                      lineHeight: 23 * u,
                      color: COLORS.navy,
                    }}
                  >
                    {c.name}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Price, Discount & Stock Inputs */}
      <View style={{ gap: 14 * u, marginTop: 16 * u }}>
        <View>
          <FieldLabel label="Price" />
          <PlaceholderInput
            value={price}
            placeholder="Product Price"
            onChangeText={setPrice}
            numeric
          />
        </View>

        <View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 6 * u,
            }}
          >
            <Text
              style={{
                fontFamily: F.bold,
                fontSize: 13 * u,
                color: COLORS.navy,
              }}
            >
              Discount
            </Text>
            {hasValidDiscount ? (
              <Text
                style={{
                  fontFamily: F.semi,
                  fontSize: 10.5 * u,
                  color: COLORS.pink,
                }}
              >
                {discountPercent}% OFF (Saves{" "}
                {peso(basePriceNum - parsedDiscountNum)})
              </Text>
            ) : null}
          </View>
          <PlaceholderInput
            value={discountPrice}
            placeholder="Discount Price"
            onChangeText={setDiscountPrice}
            numeric
          />
          {discountInvalid ? (
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 10.5 * u,
                color: COLORS.pink,
                marginTop: 4 * u,
              }}
            >
              Discount price must be less than the regular price.
            </Text>
          ) : null}
        </View>

        <View>
          <FieldLabel label="Stock" />
          <PlaceholderInput
            value={stock}
            placeholder="Product Stock"
            onChangeText={setStock}
            numeric
          />
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          marginTop: 20 * u,
          paddingBottom: 24 * u,
          opacity: valid ? 1 : 0.5,
        }}
      >
        <PillButton
          title={existing ? "Save Changes" : "Create Product"}
          onPress={onSave}
        />
      </View>
    </Page>
  );
}

export function CategoryForm() {
  const { products, categories, editingId } = useCatalog();
  const existing = categories.find((c) => c.id === editingId);
  const [name, setName] = useState(existing?.name ?? "");
  const [icon, setIcon] = useState<string>(existing?.icon ?? ICONS[0]);
  const [showIcons, setShowIcons] = useState(false);
  const [message, setMessage] = useState("");
  const [vibratingNotice, setVibratingNotice] = useState(false);

  const slideY = useRef(new Animated.Value(80 * u)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const noticeShakeX = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  const isAll = existing?.id === "all";
  const count = existing ? itemCount(products, existing) : 0;
  const ready = name.trim().length > 0;

  useEffect(() => {
    closingRef.current = false;
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(slideY, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
        tension: 90,
      }),
    ]).start();
  }, [backdropOpacity, slideY]);

  const animateClose = (afterClose?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(slideY, {
        toValue: 420 * u,
        duration: 210,
        useNativeDriver: true,
      }),
    ]).start(() => {
      goBack();
      afterClose?.();
    });
  };

  const triggerNoticeVibration = () => {
    setVibratingNotice(true);
    noticeShakeX.setValue(0);
    Animated.sequence([
      Animated.timing(noticeShakeX, {
        toValue: -7 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(noticeShakeX, {
        toValue: 7 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(noticeShakeX, {
        toValue: -5 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(noticeShakeX, {
        toValue: 5 * u,
        duration: 45,
        useNativeDriver: true,
      }),
      Animated.timing(noticeShakeX, {
        toValue: 0,
        duration: 55,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVibratingNotice(false);
    });
  };

  const onSave = async () => {
    const error = await saveCategory(existing ? existing.id : null, name, icon);
    if (error) {
      setMessage(error);
    } else {
      animateClose();
    }
  };

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: "rgba(0,0,0,0.45)",
          opacity: backdropOpacity,
          alignItems: "center",
          justifyContent: "center",
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => animateClose()}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        style={{
          width: FW - 36 * u,
          backgroundColor: COLORS.card,
          borderRadius: 18 * u,
          borderWidth: 1,
          borderColor: COLORS.border,
          padding: 16 * u,
          transform: [{ translateY: slideY }],
        }}
      >
        <Heading size={30}>
          {existing ? "Edit Category" : "New Category"}
        </Heading>

        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            gap: 12,
            marginTop: 12,
          }}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setShowIcons(!showIcons)}
            style={{
              width: 50,
              height: 50,
              borderRadius: 12,
              backgroundColor: COLORS.cream,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CategoryIcon name={icon} size={32} color="#243759" />
            <View
              style={{
                position: "absolute",
                right: -4,
                bottom: -4,
                width: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: "#243759",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons name="pencil" size={9} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: F.reg,
                fontSize: 11,
                color: "#243759",
                marginBottom: 4,
              }}
            >
              Name
            </Text>
            <TextInput
              value={name}
              onChangeText={(t) => {
                setName(t);
                setMessage("");
              }}
              autoComplete="off"
              textContentType="none"
              importantForAutofill="no"
              autoCorrect={false}
              selectionColor="#E8708C"
              style={{
                height: 34,
                borderRadius: 8,
                backgroundColor: COLORS.cream,
                paddingHorizontal: 10,
                paddingVertical: 0,
                fontFamily: F.reg,
                fontSize: 13,
                color: "#243759",
              }}
            />
          </View>
        </View>

        {showIcons ? (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 12,
              padding: 8,
              borderRadius: 10,
              backgroundColor: COLORS.cream,
            }}
          >
            {ICONS.map((iconName) => {
              const active = iconName === icon;
              return (
                <TouchableOpacity
                  key={iconName}
                  activeOpacity={0.85}
                  onPress={() => {
                    setIcon(iconName);
                    setShowIcons(false);
                  }}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    borderWidth: active ? 1.5 : 1,
                    borderColor: active ? COLORS.pink : COLORS.border,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CategoryIcon name={iconName} size={26} color="#243759" />
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {message ? (
          <Text
            style={{
              fontFamily: F.reg,
              fontSize: 11,
              color: "#E8708C",
              marginTop: 8,
            }}
          >
            {message}
          </Text>
        ) : null}

        {existing && isAll ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={triggerNoticeVibration}
            style={{ marginTop: 10 }}
          >
            <Animated.Text
              style={{
                fontFamily: vibratingNotice ? F.semi : F.reg,
                fontSize: 10,
                color: vibratingNotice ? COLORS.pink : "#243759",
                transform: [{ translateX: noticeShakeX }],
              }}
            >
              Cannot delete All Meals—it is the main category for your menu.
            </Animated.Text>
          </TouchableOpacity>
        ) : null}

        {existing && !isAll && count === 0 ? (
          <Text
            style={{
              fontFamily: F.reg,
              fontSize: 10,
              color: "#243759",
              marginTop: 10,
            }}
          >
            This category has 0 items and can be deleted by swiping left on it
            in Edit Categories.
          </Text>
        ) : null}

        {existing && !isAll && count > 0 ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={triggerNoticeVibration}
            style={{ marginTop: 10 }}
          >
            <Animated.Text
              style={{
                fontFamily: vibratingNotice ? F.semi : F.reg,
                fontSize: 10,
                color: vibratingNotice ? COLORS.pink : "#243759",
                transform: [{ translateX: noticeShakeX }],
              }}
            >
              This category has {count} items. Move or delete them to remove it.
            </Animated.Text>
          </TouchableOpacity>
        ) : null}

        <View style={{ flexDirection: "row", gap: 12 * u, marginTop: 16 * u }}>
          <View style={{ flex: 1, flexDirection: "row" }}>
            <PillButton
              title="Cancel"
              variant="navy"
              onPress={() => animateClose()}
            />
          </View>
          <View
            style={{ flex: 1, flexDirection: "row", opacity: ready ? 1 : 0.5 }}
          >
            <PillButton title="Save" onPress={onSave} />
          </View>
        </View>
      </Animated.View>
    </Animated.View>
  );
}
