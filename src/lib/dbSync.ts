import { supabase } from "./supabase";

const palette = [
  "#9DBE8A",
  "#8B6B58",
  "#B8504F",
  "#D9A441",
  "#B7A8DA",
  "#D98A3D",
];

const tints = ["#F4A5A8", "#EE8CA5", "#F2A9C0", "#B7A8DA"];

export let lastSyncError: string | null = null;

export interface DbCategoryItem {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface DbProductItem {
  id: string;
  categoryId?: string;
  name: string;
  description: string;
  category: string;
  price: number;
  old: number;
  stock: number;
  discount: string;
  available: boolean;
  color: string;
  image?: string;
}

async function requireSession() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    throw new Error("Not signed in");
  }
  return session;
}

export async function fetchCategories(): Promise<DbCategoryItem[]> {
  lastSyncError = null;
  try {
    await requireSession();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("id", { ascending: true });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row: any, idx: number) => ({
      id: String(row.id),
      name: String(row.name ?? ""),
      icon: (row.icon ?? "").trim() || "Utensils",
      color: tints[(idx + 1) % tints.length],
    }));
  } catch (err: any) {
    lastSyncError = `Categories: ${err?.message ?? "failed"}`;
    return [];
  }
}

export async function createOrUpdateCategory(cat: {
  id?: string | null;
  name: string;
  icon: string;
  createdBy?: string;
}) {
  const numericId =
    cat.id && !Number.isNaN(Number(cat.id)) ? Number(cat.id) : undefined;

  try {
    const session = await requireSession();
    if (numericId !== undefined) {
      const { data, error } = await supabase
        .from("categories")
        .update({ name: cat.name, icon: cat.icon })
        .eq("id", numericId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { data, error: null };
    }

    const { data, error } = await supabase
      .from("categories")
      .insert({
        name: cat.name,
        icon: cat.icon,
        created_by: cat.createdBy ?? session.user.id,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { data, error: null };
  } catch (err: any) {
    return { data: null, error: err?.message ?? "Failed to save category" };
  }
}

export async function deleteCategoryById(id: string) {
  const numericId = Number(id);
  if (Number.isNaN(numericId)) return null;

  try {
    await requireSession();
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", numericId);
    if (error) throw new Error(error.message);
    return null;
  } catch (err: any) {
    return err?.message ?? "Failed to delete category";
  }
}

export async function fetchProducts(): Promise<DbProductItem[]> {
  try {
    await requireSession();
    const [
      { data: prodRows, error: prodErr },
      { data: catRows, error: catErr },
    ] = await Promise.all([
      supabase.from("products").select("*").order("id", { ascending: true }),
      supabase.from("categories").select("id, name"),
    ]);

    if (prodErr) throw new Error(prodErr.message);
    if (catErr) throw new Error(catErr.message);

    const catNameById = new Map<string, string>(
      (catRows ?? []).map((c: any) => [String(c.id), c.name]),
    );

    return (prodRows ?? [])
      .filter((row: any) => row.availability !== false)
      .map((row: any, idx: number) => {
        const basePrice = Number(row.price ?? 0);
        const discountAmount = Number(row.discount ?? 0);
        const finalPrice =
          discountAmount > 0
            ? Math.max(0, basePrice - discountAmount)
            : basePrice;
        const discountPct =
          discountAmount > 0 && basePrice > 0
            ? `${Math.round((discountAmount / basePrice) * 100)}%`
            : "0%";
        const stock = Number(row.stock ?? 0);
        const catIdStr =
          row.category_id !== null && row.category_id !== undefined
            ? String(row.category_id)
            : undefined;

        return {
          id: String(row.id),
          categoryId: catIdStr,
          name: String(row.name ?? ""),
          description: row.description ?? "",
          category:
            (catIdStr ? catNameById.get(catIdStr) : undefined) ??
            "Uncategorized",
          price: finalPrice,
          old: discountAmount > 0 ? basePrice : 0,
          stock,
          discount: discountPct,
          available: Boolean(row.availability) && stock > 0,
          color: palette[idx % palette.length],
          image: row.image_url ?? undefined,
        };
      });
  } catch (err: any) {
    if (!lastSyncError) {
      lastSyncError = `Products: ${err?.message ?? "failed"}`;
    }
    return [];
  }
}

export async function saveProductToDb(product: {
  id?: string | null;
  categoryId: number;
  name: string;
  description?: string;
  price: number;
  old?: number;
  stock: number;
  image?: string;
}) {
  const hasDiscount = (product.old ?? 0) > product.price;
  const fields = {
    category_id: product.categoryId,
    name: product.name,
    description: product.description || null,
    price: hasDiscount ? product.old! : product.price,
    discount: hasDiscount ? product.old! - product.price : 0,
    stock: product.stock,
    availability: true,
    image_url: product.image || null,
  };

  const numericId =
    product.id && !Number.isNaN(Number(product.id))
      ? Number(product.id)
      : undefined;

  try {
    await requireSession();
    if (numericId !== undefined) {
      const { data, error } = await supabase
        .from("products")
        .update(fields)
        .eq("id", numericId)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    }

    const { data, error } = await supabase
      .from("products")
      .insert(fields)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  } catch {
    return null;
  }
}

export async function updateProductStockInDb(id: string, stock: number) {
  const numericId = Number(id);
  if (Number.isNaN(numericId)) return;
  try {
    await requireSession();
    await supabase.from("products").update({ stock }).eq("id", numericId);
  } catch {}
}

export async function archiveProductById(id: string) {
  const numericId = Number(id);
  if (Number.isNaN(numericId)) return;
  try {
    await requireSession();
    await supabase
      .from("products")
      .update({ availability: false })
      .eq("id", numericId);
  } catch {}
}

type DbOrderStatus = "PENDING" | "COMPLETED" | "CANCELLED";
export type UiOrderStatus = "Pending" | "Complete" | "Cancelled";

function toUiStatus(status: string): UiOrderStatus {
  switch (status?.toUpperCase()) {
    case "COMPLETED":
      return "Complete";
    case "CANCELLED":
      return "Cancelled";
    default:
      return "Pending";
  }
}

function toDbStatus(status: string): DbOrderStatus {
  switch (status?.toLowerCase()) {
    case "complete":
    case "completed":
      return "COMPLETED";
    case "cancelled":
      return "CANCELLED";
    default:
      return "PENDING";
  }
}

function toUiOrderType(orderType?: string | null): string {
  if (!orderType) return "Dine In";
  return orderType === "TAKE_OUT" ? "Take Out" : "Dine In";
}

function toDbOrderType(mode?: string): "DINE_IN" | "TAKE_OUT" {
  return mode?.toLowerCase().includes("take") ? "TAKE_OUT" : "DINE_IN";
}

export async function fetchOrders() {
  try {
    await requireSession();
    const [
      { data: orderRows, error: orderErr },
      { data: itemRows, error: itemErr },
      { data: prodRows, error: prodErr },
    ] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .order("ordered_at", { ascending: false }),
      supabase.from("order_items").select("*"),
      supabase.from("products").select("id, name, image_url, category_id"),
    ]);

    if (orderErr) throw new Error(orderErr.message);
    if (itemErr) throw new Error(itemErr.message);
    if (prodErr) throw new Error(prodErr.message);

    const prodById = new Map<string, any>(
      (prodRows ?? []).map((p: any) => [String(p.id), p]),
    );

    const itemsByOrderId = new Map<string, any[]>();
    for (const item of itemRows ?? []) {
      const key = String(item.order_id);
      const list = itemsByOrderId.get(key) ?? [];
      list.push(item);
      itemsByOrderId.set(key, list);
    }

    return (orderRows ?? []).map((row: any) => {
      const rawItems = itemsByOrderId.get(String(row.id)) ?? [];
      const items = rawItems.map((item: any, idx: number) => {
        const prod = prodById.get(String(item.product_id));
        return {
          id: String(item.product_id),
          orderItemId: String(item.id),
          name: prod?.name ?? `Product #${item.product_id}`,
          qty: Number(item.quantity ?? 1),
          price: Number(item.unit_price ?? 0),
          image: prod?.image_url ?? undefined,
          color: palette[(prod?.category_id ?? idx) % palette.length],
        };
      });

      const totalPrice = items.reduce(
        (sum: number, item: any) => sum + item.price * item.qty,
        0,
      );

      return {
        id: String(row.id),
        employeeId: row.employee_id,
        customerId: row.customer_id,
        date: row.ordered_at ?? "",
        status: toUiStatus(row.status),
        price: totalPrice,
        mode: toUiOrderType(row.order_type),
        color: "#F4A3B3",
        items,
      };
    });
  } catch (err: any) {
    if (!lastSyncError) {
      lastSyncError = `Orders: ${err?.message ?? "failed"}`;
    }
    return [];
  }
}

export async function createOrderInDb(params: {
  employeeId?: string | null;
  customerId?: string | null;
  mode?: string;
  status?: UiOrderStatus;
  items: { productId: string; quantity: number; unitPrice: number }[];
}) {
  try {
    const session = await requireSession();
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .insert({
        employee_id: params.employeeId ?? session.user.id,
        customer_id: params.customerId ?? null,
        status: toDbStatus(params.status ?? "Pending"),
        order_type: toDbOrderType(params.mode),
      })
      .select()
      .single();

    if (orderErr) throw new Error(orderErr.message);

    if (order?.id && params.items.length > 0) {
      const rows = params.items.map((item) => ({
        order_id: order.id,
        product_id: Number(item.productId),
        quantity: item.quantity,
        unit_price: item.unitPrice,
      }));
      const { error: itemsErr } = await supabase
        .from("order_items")
        .insert(rows);
      if (itemsErr) throw new Error(itemsErr.message);
    }

    return order;
  } catch {
    return null;
  }
}

export async function updateOrderStatusInDb(id: string, status: UiOrderStatus) {
  const numericId = Number(id);
  if (Number.isNaN(numericId)) return;
  try {
    await requireSession();
    await supabase
      .from("orders")
      .update({ status: toDbStatus(status) })
      .eq("id", numericId);
  } catch {}
}

export async function fetchShopSettings() {
  try {
    await requireSession();
    const { data, error } = await supabase
      .from("shop_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);

    return {
      lowStockThreshold: Number(data?.low_stock_threshold ?? 5),
      updatedBy: data?.updated_by,
      updatedAt: data?.updated_at,
    };
  } catch {
    return { lowStockThreshold: 5 };
  }
}

export async function fetchProfiles() {
  try {
    await requireSession();
    const { data, error } = await supabase.from("profiles").select("*");
    if (error) throw new Error(error.message);
    return data ?? [];
  } catch {
    return [];
  }
}
