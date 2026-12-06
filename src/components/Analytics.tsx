import AnalyticsIcon from "@/assets/icons/analytics.svg";
import BagIcon from "@/assets/icons/bag.svg";
import FlameIcon from "@/assets/icons/flame.svg";
import MinusIcon from "@/assets/icons/minus.svg";
import ProductsIcon from "@/assets/icons/products.svg";
import ReceiptIcon from "@/assets/icons/receipt.svg";
import RevenueIcon from "@/assets/icons/revenue.svg";
import TrendingDownIcon from "@/assets/icons/trending-down.svg";
import TrendingUpIcon from "@/assets/icons/trending-up.svg";
import UsersIcon from "@/assets/icons/users.svg";
import { useCatalog } from "@/catalogStore";
import {
  COLORS,
  Card,
  F,
  Heading,
  IconBtn,
  Page,
  Thumb,
  TintedIcon,
  u,
  type SvgIcon,
} from "@/components/Ui";
import { peso } from "@/data/products";
import { useManageState } from "@/manageStore";
import { useSettings } from "@/settingsStore";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useCallback } from "react";
import { ScrollView, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

const T = {
  label: 10,
  body: 12.5,
  sub: 20,
  title: 32,
  display: 52,
};

const S = {
  xxs: 3 * u,
  xs: 5 * u,
  sm: 8 * u,
  md: 13 * u,
  lg: 21 * u,
  xl: 34 * u,
  xxl: 55 * u,
};

const RADIUS_LG = 21 * u;
const DAY = 86400000;

const SLICES = ["#E86A8A", "#EE8BA4", "#F4A5A8", "#F2BFCB"];

const KEEP_ICONS = [AnalyticsIcon];

function stamp(order: any): number | null {
  const v = order.createdAt ?? order.date ?? order.time ?? order.timestamp;
  if (v === undefined || v === null) return null;
  const t = typeof v === "number" ? v : new Date(v).getTime();
  return Number.isNaN(t) ? null : t;
}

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

function Pill({
  text,
  bg,
  color,
}: {
  text: string;
  bg: string;
  color: string;
}) {
  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 10 * u,
        paddingHorizontal: 10 * u,
        paddingVertical: 5 * u,
      }}
    >
      <Text
        style={{
          fontFamily: F.semi,
          fontSize: 11.5 * u,
          lineHeight: 14 * u,
          color,
        }}
      >
        {text}
      </Text>
    </View>
  );
}

type Forecast = {
  id: string;
  name: string;
  category: string;
  stock: number;
  perDay: number;
  sold: number;
  daysLeft: number | null;
  color: string;
  image?: string;
};

function ForecastCard({
  items,
  atRisk,
}: {
  items: Forecast[];
  atRisk: number;
}) {
  return (
    <Card
      style={{
        padding: S.lg,
        paddingBottom: 6 * u,
        borderRadius: RADIUS_LG,
        overflow: "hidden",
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
            fontFamily: F.title,
            fontSize: 28 * u,
            lineHeight: 34 * u,
            color: COLORS.navy,
            includeFontPadding: false,
          }}
        >
          Stock Forecast
        </Text>
        <Pill text={`${atRisk} at risk`} bg="#D5D6DA" color="#3D4856" />
      </View>

      <ScrollView
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        style={{ maxHeight: 268 * u, marginTop: 14 * u }}
        contentContainerStyle={{ gap: 12 * u, paddingBottom: 12 * u }}
      >
        {items.length === 0 ? (
          <Text
            style={{
              fontFamily: F.reg,
              fontSize: T.body * u,
              color: COLORS.navy,
              paddingBottom: S.md,
            }}
          >
            Everything is stocked up.
          </Text>
        ) : null}

        {items.map((p) => {
          const out = p.stock === 0;
          return (
            <View
              key={p.id}
              style={{
                backgroundColor: COLORS.bg,
                borderWidth: 1,
                borderColor: out ? "#C5B4BC" : "#F3A8B8",
                borderRadius: 18 * u,
                paddingHorizontal: 14 * u,
                paddingVertical: 12 * u,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10 * u,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: F.title,
                      fontSize: 24 * u,
                      lineHeight: 29 * u,
                      color: COLORS.navy,
                      includeFontPadding: false,
                    }}
                  >
                    {p.name}
                  </Text>
                </View>
                {out ? (
                  <Pill text="Out of stock" bg="#D8C9CE" color="#7B6A73" />
                ) : (
                  <Pill
                    text={`~${p.daysLeft?.toFixed(1)} days left`}
                    bg="#F9C6D2"
                    color="#E95A82"
                  />
                )}
              </View>

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "flex-end",
                  marginTop: 10 * u,
                  gap: 12 * u,
                }}
              >
                <Thumb
                  width={96 * u}
                  height={62}
                  color={p.color}
                  source={p.image ? { uri: p.image } : undefined}
                />
                <View style={{ flex: 1, gap: 3 * u }}>
                  <Text
                    style={{
                      fontFamily: F.reg,
                      fontSize: 12 * u,
                      lineHeight: 16 * u,
                      color: COLORS.navy,
                      opacity: 0.72,
                    }}
                  >
                    {p.category}
                  </Text>
                  <Text
                    style={{
                      fontFamily: F.reg,
                      fontSize: 12 * u,
                      lineHeight: 16 * u,
                      color: COLORS.navy,
                      opacity: 0.85,
                    }}
                  >
                    {p.perDay.toFixed(1)}/day ({p.sold} sold in 7d)
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: F.semi,
                    fontSize: 12 * u,
                    lineHeight: 16 * u,
                    color: out ? "#7B6A73" : "#E95A82",
                  }}
                >
                  {out ? "No Stock" : `Only ${p.stock} left`}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </Card>
  );
}

function RevenueBar({ value }: { value: string }) {
  const iconSize = 44 * u;
  return (
    <Card
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14 * u,
        paddingHorizontal: 16 * u,
        paddingVertical: 14 * u,
        borderRadius: 18 * u,
      }}
    >
      <View
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: iconSize / 2,
          backgroundColor: "#EE6E8D",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <TintedIcon
          Icon={RevenueIcon}
          width={18 * u}
          height={18 * u}
          color={COLORS.navy}
        />
      </View>
      <View style={{ gap: 2 * u }}>
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 13 * u,
            lineHeight: 17 * u,
            color: COLORS.navy,
            opacity: 0.78,
          }}
        >
          All Time Revenue
        </Text>
        <Text
          style={{
            fontFamily: F.bold,
            fontSize: 21 * u,
            lineHeight: 26 * u,
            color: COLORS.navy,
          }}
        >
          {value}
        </Text>
      </View>
    </Card>
  );
}

function MiniStat({
  label,
  value,
  Icon,
  tint,
}: {
  label: string;
  value: string;
  Icon: SvgIcon;
  tint: string;
}) {
  const iconSize = 44 * u;
  return (
    <Card
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 12 * u,
        paddingHorizontal: 14 * u,
        paddingVertical: 14 * u,
        borderRadius: 18 * u,
      }}
    >
      <View
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: iconSize / 2,
          backgroundColor: tint,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <TintedIcon
          Icon={Icon}
          width={18 * u}
          height={18 * u}
          color={COLORS.navy}
        />
      </View>
      <View style={{ flex: 1, gap: 2 * u }}>
        <Text
          numberOfLines={1}
          style={{
            fontFamily: F.reg,
            fontSize: 12.5 * u,
            lineHeight: 17 * u,
            color: COLORS.navy,
            opacity: 0.78,
          }}
        >
          {label}
        </Text>
        <Text
          style={{
            fontFamily: F.bold,
            fontSize: 21 * u,
            lineHeight: 26 * u,
            color: COLORS.navy,
          }}
        >
          {value}
        </Text>
      </View>
    </Card>
  );
}

function Highlight({
  Icon,
  title,
  name,
  note,
  color,
}: {
  Icon: SvgIcon;
  title: string;
  name: string;
  note: string;
  color: string;
}) {
  return (
    <View
      style={{
        backgroundColor: color,
        borderRadius: RADIUS_LG,
        paddingVertical: 22 * u,
        paddingHorizontal: S.lg,
        overflow: "hidden",
        alignItems: "center",
      }}
    >
      <Bubble size={126} top={-36} right={-16} />
      <Bubble size={118} top={28} left={-24} />
      <Bubble size={82} top={76} right={22} />

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 * u }}>
        <TintedIcon
          Icon={Icon}
          width={16 * u}
          height={16 * u}
          color="#FFFFFF"
        />
        <Text
          style={{
            fontFamily: F.title,
            fontSize: 23 * u,
            lineHeight: 28 * u,
            color: "rgba(255,255,255,0.94)",
            includeFontPadding: false,
          }}
        >
          {title}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontFamily: F.title,
          fontSize: 54 * u,
          lineHeight: 64 * u,
          color: "rgba(255,255,255,0.68)",
          textAlign: "center",
          marginVertical: 4 * u,
          includeFontPadding: false,
        }}
      >
        {name}
      </Text>
      <Text
        style={{
          fontFamily: F.reg,
          fontSize: 12.5 * u,
          lineHeight: 17 * u,
          color: "rgba(255,255,255,0.92)",
        }}
      >
        {note}
      </Text>
    </View>
  );
}

type Metric = {
  label: string;
  Icon: SvgIcon;
  tint: string;
  value: string;
  prior: string;
  change: number;
};

function ComparisonRow({ m }: { m: Metric }) {
  const up = m.change > 0;
  const down = m.change < 0;
  const sign = up ? "+" : "";
  const formattedPct =
    Math.abs(m.change % 1) < 0.05
      ? `${sign}${Math.round(m.change)}%`
      : `${sign}${m.change.toFixed(1)}%`;

  const badgeBg = up ? "#F6C3D0" : down ? "#CFC3C8" : "#D5D6DA";
  const badgeColor = up ? "#E95A82" : down ? "#5A4F57" : "#5A5D66";
  const Arrow = up ? TrendingUpIcon : down ? TrendingDownIcon : MinusIcon;
  const iconSize = 44 * u;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14 * u,
        backgroundColor: COLORS.bg,
        borderRadius: 18 * u,
        paddingHorizontal: 14 * u,
        paddingVertical: 12 * u,
      }}
    >
      <View
        style={{
          width: iconSize,
          height: iconSize,
          borderRadius: iconSize / 2,
          backgroundColor: m.tint,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <TintedIcon
          Icon={m.Icon}
          width={18 * u}
          height={18 * u}
          color={COLORS.navy}
        />
      </View>
      <View style={{ flex: 1, gap: 2 * u }}>
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 13 * u,
            lineHeight: 17 * u,
            color: COLORS.navy,
            opacity: 0.78,
          }}
        >
          {m.label}
        </Text>
        <Text
          style={{
            fontFamily: F.bold,
            fontSize: 21 * u,
            lineHeight: 26 * u,
            color: COLORS.navy,
          }}
        >
          {m.value}
        </Text>
      </View>
      <View style={{ alignItems: "flex-end", gap: 4 * u }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5 * u,
            backgroundColor: badgeBg,
            borderRadius: 10 * u,
            paddingHorizontal: 10 * u,
            paddingVertical: 5 * u,
          }}
        >
          <TintedIcon
            Icon={Arrow}
            width={14 * u}
            height={14 * u}
            color={badgeColor}
          />
          <Text
            style={{
              fontFamily: F.semi,
              fontSize: 12.5 * u,
              lineHeight: 16 * u,
              color: badgeColor,
            }}
          >
            {formattedPct}
          </Text>
        </View>
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 11 * u,
            lineHeight: 14 * u,
            color: COLORS.navy,
            opacity: 0.68,
          }}
        >
          Prior 7d: {m.prior}
        </Text>
      </View>
    </View>
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createRoundedWedgePath(
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  startDeg: number,
  endDeg: number,
  cornerRadius: number,
) {
  const span = Math.max(0.5, endDeg - startDeg);
  const band = Math.max(1, rOut - rIn);
  const cr = Math.min(cornerRadius, band * 0.42, rIn * 0.22);

  const outerAngleInset = Math.min(
    span * 0.22,
    (cr / Math.max(rOut, 1)) * (180 / Math.PI),
  );
  const innerAngleInset = Math.min(
    span * 0.22,
    (cr / Math.max(rIn, 1)) * (180 / Math.PI),
  );

  const a0 = startDeg;
  const a1 = endDeg;

  const pOutStartEdge = polarToCartesian(cx, cy, rOut - cr, a0);
  const pOutStartArc = polarToCartesian(cx, cy, rOut, a0 + outerAngleInset);
  const pOutEndArc = polarToCartesian(cx, cy, rOut, a1 - outerAngleInset);
  const pOutEndEdge = polarToCartesian(cx, cy, rOut - cr, a1);

  const pInEndEdge = polarToCartesian(cx, cy, rIn + cr, a1);
  const pInEndArc = polarToCartesian(cx, cy, rIn, a1 - innerAngleInset);
  const pInStartArc = polarToCartesian(cx, cy, rIn, a0 + innerAngleInset);
  const pInStartEdge = polarToCartesian(cx, cy, rIn + cr, a0);

  const midSweep = Math.max(0.2, a1 - a0 - outerAngleInset * 2);
  const largeArcOuter = midSweep > 180 ? 1 : 0;

  const midSweepInner = Math.max(0.2, a1 - a0 - innerAngleInset * 2);
  const largeArcInner = midSweepInner > 180 ? 1 : 0;

  return [
    `M ${pOutStartEdge.x.toFixed(2)} ${pOutStartEdge.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, rOut, a0).x.toFixed(2)} ${polarToCartesian(cx, cy, rOut, a0).y.toFixed(2)} ${pOutStartArc.x.toFixed(2)} ${pOutStartArc.y.toFixed(2)}`,
    `A ${rOut.toFixed(2)} ${rOut.toFixed(2)} 0 ${largeArcOuter} 1 ${pOutEndArc.x.toFixed(2)} ${pOutEndArc.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, rOut, a1).x.toFixed(2)} ${polarToCartesian(cx, cy, rOut, a1).y.toFixed(2)} ${pOutEndEdge.x.toFixed(2)} ${pOutEndEdge.y.toFixed(2)}`,
    `L ${pInEndEdge.x.toFixed(2)} ${pInEndEdge.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, rIn, a1).x.toFixed(2)} ${polarToCartesian(cx, cy, rIn, a1).y.toFixed(2)} ${pInEndArc.x.toFixed(2)} ${pInEndArc.y.toFixed(2)}`,
    `A ${rIn.toFixed(2)} ${rIn.toFixed(2)} 0 ${largeArcInner} 0 ${pInStartArc.x.toFixed(2)} ${pInStartArc.y.toFixed(2)}`,
    `Q ${polarToCartesian(cx, cy, rIn, a0).x.toFixed(2)} ${polarToCartesian(cx, cy, rIn, a0).y.toFixed(2)} ${pInStartEdge.x.toFixed(2)} ${pInStartEdge.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function Donut({
  slices,
  total,
}: {
  slices: { value: number; color: string }[];
  total: number;
}) {
  const size = 196 * u;
  const cx = size / 2;
  const cy = size / 2;
  const rOut = 92 * u;
  const rIn = 52 * u;
  const sum = slices.reduce((s, x) => s + x.value, 0);
  const gapDeg = slices.length > 1 ? 2.6 : 0;
  const cornerRadius = 4.5 * u;

  let cursor = 0;
  const wedges =
    sum > 0
      ? slices.map((s, i) => {
          const span = (s.value / sum) * 360;
          const startDeg = cursor + gapDeg / 2;
          const endDeg = Math.max(startDeg + 0.6, cursor + span - gapDeg / 2);
          cursor += span;
          return {
            key: i,
            color: s.color,
            d: createRoundedWedgePath(
              cx,
              cy,
              rIn,
              rOut,
              startDeg,
              endDeg,
              cornerRadius,
            ),
          };
        })
      : [
          {
            key: 0,
            color: COLORS.border,
            d: createRoundedWedgePath(cx, cy, rIn, rOut, 0, 359.99, 0),
          },
        ];

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Svg width={size} height={size}>
        {wedges.map((w) => (
          <Path key={w.key} d={w.d} fill={w.color} />
        ))}
      </Svg>
      <View style={{ position: "absolute", alignItems: "center" }}>
        <Text
          style={{
            fontFamily: F.bold,
            fontSize: 22 * u,
            lineHeight: 26 * u,
            color: COLORS.navy,
          }}
        >
          {total}
        </Text>
        <Text
          style={{
            fontFamily: F.reg,
            fontSize: 12.5 * u,
            lineHeight: 16 * u,
            color: COLORS.navy,
          }}
        >
          items sold
        </Text>
      </View>
    </View>
  );
}

function LegendRow({
  color,
  name,
  percent,
}: {
  color: string;
  name: string;
  percent: number;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 14 * u,
        paddingVertical: 3 * u,
      }}
    >
      <View
        style={{
          width: 14 * u,
          height: 14 * u,
          borderRadius: (14 * u) / 2,
          backgroundColor: color,
        }}
      />
      <Text
        numberOfLines={1}
        style={{
          fontFamily: F.reg,
          fontSize: 13.5 * u,
          lineHeight: 19 * u,
          color: COLORS.navy,
          flex: 1,
        }}
      >
        {name}
      </Text>
      <Text
        style={{
          fontFamily: F.bold,
          fontSize: 13.5 * u,
          lineHeight: 19 * u,
          color: COLORS.navy,
        }}
      >
        {percent}%
      </Text>
    </View>
  );
}

function change(current: number, prior: number) {
  if (prior === 0) return current > 0 ? 100 : 0;
  return ((current - prior) / prior) * 100;
}

export default function Analytics({ onBack }: { onBack?: () => void }) {
  const router = useRouter();
  const { role, threshold } = useSettings();
  const { orders } = useManageState();
  const { products } = useCatalog();

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }, [onBack, router]);

  if (role !== "admin") return null;

  const now = Date.now();
  const completed = orders.filter((o) => o.status === "Complete");

  const inCurrent = completed.filter((o) => {
    const t = stamp(o);
    return t === null || now - t <= 7 * DAY;
  });
  const inPrior = completed.filter((o) => {
    const t = stamp(o);
    return t !== null && now - t > 7 * DAY && now - t <= 14 * DAY;
  });

  const totals = (list: typeof completed) => {
    const revenue = list.reduce((sum, o) => sum + o.price, 0);
    const items = list.reduce(
      (sum, o) => sum + (o.items ?? []).reduce((s, i) => s + i.qty, 0),
      0,
    );
    return {
      revenue,
      items,
      count: list.length,
      avg: list.length > 0 ? revenue / list.length : 0,
    };
  };

  const cur = totals(inCurrent);
  const pri = totals(inPrior);

  const revenue = completed.reduce((sum, o) => sum + o.price, 0);
  const customers = completed.length;

  const productById = new Map(products.map((p) => [p.id, p]));
  const byName: Record<string, { qty: number; revenue: number }> = {};
  const byCategory: Record<string, number> = {};
  const soldWeek: Record<string, number> = {};

  completed.forEach((o) =>
    (o.items ?? []).forEach((i) => {
      const row = byName[i.name] ?? { qty: 0, revenue: 0 };
      row.qty += i.qty;
      row.revenue += i.qty * i.price;
      byName[i.name] = row;

      const category = productById.get(i.id)?.category ?? "Other";
      byCategory[category] = (byCategory[category] ?? 0) + i.qty;
    }),
  );

  inCurrent.forEach((o) =>
    (o.items ?? []).forEach((i) => {
      soldWeek[i.id] = (soldWeek[i.id] ?? 0) + i.qty;
    }),
  );

  const rows = Object.entries(byName);
  const sold = rows.reduce((sum, [, r]) => sum + r.qty, 0);

  const best = [...rows].sort((a, b) => b[1].qty - a[1].qty)[0];
  const worst =
    rows.length >= 2
      ? [...rows].sort((a, b) => a[1].qty - b[1].qty)[0]
      : undefined;
  const salesText = (n: number) =>
    `${n} ${n === 1 ? "sale" : "sales"} during this period`;

  const forecast: Forecast[] = products
    .map((p) => {
      const week = soldWeek[p.id] ?? 0;
      const perDay = week / 7;
      return {
        id: p.id,
        name: p.name,
        category: p.category,
        stock: p.stock,
        perDay,
        sold: week,
        daysLeft: perDay > 0 ? p.stock / perDay : null,
        color: p.color,
        image: p.image,
      };
    })
    .filter(
      (p) =>
        p.stock === 0 ||
        p.stock <= threshold ||
        (p.daysLeft !== null && p.daysLeft <= 14),
    )
    .sort((a, b) => {
      const da = a.stock === 0 ? -1 : (a.daysLeft ?? Infinity);
      const db = b.stock === 0 ? -1 : (b.daysLeft ?? Infinity);
      return da - db;
    });

  const atRisk = forecast.filter(
    (p) => p.stock === 0 || (p.daysLeft !== null && p.daysLeft <= 7),
  ).length;

  const metrics: Metric[] = [
    {
      label: "Revenue",
      Icon: RevenueIcon,
      tint: "#EE6E8D",
      value: peso(cur.revenue),
      prior: peso(pri.revenue),
      change: change(cur.revenue, pri.revenue),
    },
    {
      label: "Items Sold",
      Icon: ProductsIcon,
      tint: "#F4A5A8",
      value: String(cur.items),
      prior: String(pri.items),
      change: change(cur.items, pri.items),
    },
    {
      label: "Orders",
      Icon: BagIcon,
      tint: "#9B8CC4",
      value: String(cur.count),
      prior: String(pri.count),
      change: change(cur.count, pri.count),
    },
    {
      label: "Avg. Order Value",
      Icon: ReceiptIcon,
      tint: "#F8C99B",
      value: peso(cur.avg),
      prior: peso(pri.avg),
      change: change(cur.avg, pri.avg),
    },
  ];

  const categories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const categorySum = categories.reduce((sum, [, n]) => sum + n, 0);

  const byRevenue = [...rows].sort((a, b) => b[1].revenue - a[1].revenue);
  const itemRevenue = byRevenue.reduce((sum, [, r]) => sum + r.revenue, 0);
  const top = byRevenue.slice(0, 3);
  const otherRevenue = byRevenue
    .slice(3)
    .reduce((sum, [, r]) => sum + r.revenue, 0);
  const revenueParts = [
    ...top.map(([name, r]) => ({ name, value: r.revenue })),
    ...(otherRevenue > 0 ? [{ name: "Others", value: otherRevenue }] : []),
  ];

  const endRadius = 11 * u;

  return (
    <Page
      headerHeight={144}
      bubbles={[
        { size: 145, top: -64, left: 96 },
        { size: 78, top: 28, left: 192 },
        { size: 28, top: 8, left: 292 },
      ]}
      left={<IconBtn name="arrow-back" onPress={handleBack} />}
    >
      <View style={{ marginBottom: 10 * u }}>
        <Text
          style={{
            fontFamily: F.title,
            fontSize: 34 * u,
            lineHeight: 40 * u,
            color: COLORS.navy,
            includeFontPadding: false,
          }}
        >
          Analytics
        </Text>
      </View>

      <View style={{ gap: 14 * u, paddingBottom: S.xxl }}>
        <ForecastCard items={forecast} atRisk={atRisk} />

        <RevenueBar value={peso(revenue)} />

        <View style={{ flexDirection: "row", gap: 12 * u }}>
          <MiniStat
            label="Total Customers"
            value={String(customers)}
            Icon={UsersIcon}
            tint="#F4A5A8"
          />
          <MiniStat
            label="Products Sold"
            value={String(sold)}
            Icon={ProductsIcon}
            tint="#9B8CC4"
          />
        </View>

        <Highlight
          Icon={FlameIcon}
          title="All Time Top Selling!"
          name={best ? best[0] : "No sales yet"}
          note={best ? salesText(best[1].qty) : "Complete an order to see this"}
          color="#EE6E8D"
        />

        <Highlight
          Icon={TrendingDownIcon}
          title="All Time Lowest Sales!"
          name={worst ? worst[0] : "No data yet"}
          note={
            worst ? salesText(worst[1].qty) : "Needs at least two items sold"
          }
          color="#F4A5A8"
        />

        <Card style={{ padding: S.lg, borderRadius: RADIUS_LG }}>
          <Text
            style={{
              fontFamily: F.title,
              fontSize: 28 * u,
              lineHeight: 34 * u,
              color: COLORS.navy,
              textAlign: "center",
              includeFontPadding: false,
              marginBottom: 16 * u,
            }}
          >
            Period Comparison
          </Text>
          <View style={{ gap: 12 * u }}>
            {metrics.map((m) => (
              <ComparisonRow key={m.label} m={m} />
            ))}
          </View>
        </Card>

        <Card
          style={{
            padding: S.lg,
            borderRadius: RADIUS_LG,
            alignItems: "center",
          }}
        >
          <Heading size={28} center>
            Sales by Category
          </Heading>
          <View style={{ marginTop: S.lg }}>
            <Donut
              total={sold}
              slices={categories.map(([, n], i) => ({
                value: n,
                color: SLICES[i % SLICES.length],
              }))}
            />
          </View>
          <View
            style={{
              alignSelf: "stretch",
              gap: S.sm,
              marginTop: S.lg,
              paddingHorizontal: S.lg,
            }}
          >
            {categories.length === 0 ? (
              <Text
                style={{
                  fontFamily: F.reg,
                  fontSize: T.body * u,
                  color: COLORS.navy,
                  textAlign: "center",
                }}
              >
                No sales yet
              </Text>
            ) : null}
            {categories.map(([name, n], i) => (
              <LegendRow
                key={name}
                color={SLICES[i % SLICES.length]}
                name={name}
                percent={
                  categorySum > 0 ? Math.round((n / categorySum) * 100) : 0
                }
              />
            ))}
          </View>
        </Card>

        <Card style={{ padding: S.lg, borderRadius: RADIUS_LG }}>
          <Text
            style={{
              fontFamily: F.title,
              fontSize: 28 * u,
              lineHeight: 34 * u,
              color: COLORS.navy,
              includeFontPadding: false,
            }}
          >
            Item Revenue Chart
          </Text>
          <Text
            style={{
              fontFamily: F.bold,
              fontSize: 22 * u,
              lineHeight: 28 * u,
              color: COLORS.navy,
              marginTop: 8 * u,
            }}
          >
            {peso(revenue)}
          </Text>

          <View
            style={{
              flexDirection: "row",
              height: 28 * u,
              backgroundColor:
                revenueParts.length === 0 ? COLORS.border : "transparent",
              borderRadius: revenueParts.length === 0 ? endRadius : 0,
              gap: 6 * u,
              marginTop: 18 * u,
            }}
          >
            {revenueParts.map((part, i) => {
              const isFirst = i === 0;
              const isLast = i === revenueParts.length - 1;
              return (
                <View
                  key={part.name}
                  style={{
                    flex: Math.max(part.value, 0.01),
                    backgroundColor: SLICES[i % SLICES.length],
                    borderTopLeftRadius: isFirst ? endRadius : 0,
                    borderBottomLeftRadius: isFirst ? endRadius : 0,
                    borderTopRightRadius: isLast ? endRadius : 0,
                    borderBottomRightRadius: isLast ? endRadius : 0,
                  }}
                />
              );
            })}
          </View>

          <View
            style={{
              gap: 14 * u,
              marginTop: 22 * u,
              paddingHorizontal: 8 * u,
            }}
          >
            {revenueParts.length === 0 ? (
              <Text
                style={{
                  fontFamily: F.reg,
                  fontSize: T.body * u,
                  color: COLORS.navy,
                }}
              >
                No sales yet
              </Text>
            ) : null}
            {revenueParts.map((part, i) => (
              <LegendRow
                key={part.name}
                color={SLICES[i % SLICES.length]}
                name={part.name}
                percent={
                  itemRevenue > 0
                    ? Math.round((part.value / itemRevenue) * 100)
                    : 0
                }
              />
            ))}
          </View>
        </Card>
      </View>
    </Page>
  );
}
