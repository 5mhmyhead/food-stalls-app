import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL || "").trim();
const supabaseAnonKey = (
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || ""
).trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function authorizeUser(request: Request) {
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    return { error: "Missing session token", status: 401 };
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser(token);

  if (authError || !user) {
    return { error: "Invalid or expired session", status: 401 };
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: profile } = await adminClient
    .from("profiles")
    .select("id, account_type")
    .eq("id", user.id)
    .single();

  return {
    user,
    role: profile?.account_type || "WORKER",
    adminClient,
  };
}

export async function GET(request: Request) {
  const auth = await authorizeUser(request);
  if ("error" in auth) return json({ error: auth.error }, auth.status);

  const resource = new URL(request.url).searchParams.get("resource");
  const { adminClient } = auth;

  switch (resource) {
    case "categories": {
      const { data, error } = await adminClient
        .from("categories")
        .select("id, created_by, name, icon")
        .order("id", { ascending: true });
      if (error) return json({ error: error.message }, 400);
      return json({ data });
    }

    case "products": {
      const [prodRes, catRes] = await Promise.all([
        adminClient
          .from("products")
          .select(
            "id, category_id, name, description, price, stock, discount, availability, image_url",
          )
          .eq("availability", true)
          .order("id", { ascending: true }),
        adminClient.from("categories").select("id, name"),
      ]);
      if (prodRes.error) return json({ error: prodRes.error.message }, 400);
      return json({
        products: prodRes.data ?? [],
        categories: catRes.data ?? [],
      });
    }

    case "orders": {
      const [ordersRes, itemsRes, prodsRes] = await Promise.all([
        adminClient
          .from("orders")
          .select(
            "id, employee_id, customer_id, status, ordered_at, order_type",
          )
          .order("id", { ascending: false }),
        adminClient
          .from("order_items")
          .select("id, order_id, product_id, quantity, unit_price"),
        adminClient.from("products").select("id, name, image_url, category_id"),
      ]);
      if (ordersRes.error) return json({ error: ordersRes.error.message }, 400);
      return json({
        orders: ordersRes.data ?? [],
        items: itemsRes.data ?? [],
        products: prodsRes.data ?? [],
      });
    }

    case "shop_settings": {
      const { data, error } = await adminClient
        .from("shop_settings")
        .select("id, low_stock_threshold, updated_by, updated_at")
        .eq("id", 1)
        .single();
      if (error) return json({ error: error.message }, 400);
      return json({ data });
    }

    case "profiles": {
      const { data, error } = await adminClient
        .from("profiles")
        .select("id, username, account_type, email, created_at")
        .order("username", { ascending: true });
      if (error) return json({ error: error.message }, 400);
      return json({ data });
    }

    default:
      return json({ error: "Unknown resource" }, 400);
  }
}

export async function POST(request: Request) {
  const auth = await authorizeUser(request);
  if ("error" in auth) return json({ error: auth.error }, auth.status);

  const { user, role, adminClient } = auth;
  const body = await request.json();
  const { action, payload } = body || {};

  const adminActions = [
    "save_category",
    "delete_category",
    "save_product",
    "archive_product",
  ];
  if (adminActions.includes(action) && role !== "ADMIN") {
    return json({ error: "Forbidden: ADMIN role required" }, 403);
  }

  switch (action) {
    case "save_category": {
      if (payload.id) {
        const { data, error } = await adminClient
          .from("categories")
          .update({ name: payload.name, icon: payload.icon })
          .eq("id", payload.id)
          .select()
          .single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      const { data, error } = await adminClient
        .from("categories")
        .insert({
          name: payload.name,
          icon: payload.icon,
          created_by: user.id,
        })
        .select()
        .single();
      if (error) return json({ error: error.message }, 400);
      return json({ data });
    }

    case "delete_category": {
      const { error } = await adminClient
        .from("categories")
        .delete()
        .eq("id", payload.id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    case "save_product": {
      if (payload.id) {
        const { data, error } = await adminClient
          .from("products")
          .update(payload.fields)
          .eq("id", payload.id)
          .select()
          .single();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }
      const { data, error } = await adminClient
        .from("products")
        .insert(payload.fields)
        .select()
        .single();
      if (error) return json({ error: error.message }, 400);
      return json({ data });
    }

    case "update_stock": {
      const { error } = await adminClient
        .from("products")
        .update({ stock: payload.stock, availability: true })
        .eq("id", payload.id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    case "archive_product": {
      const { error } = await adminClient
        .from("products")
        .update({ availability: false, stock: 0 })
        .eq("id", payload.id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    case "create_order": {
      const { data: orderRow, error: orderError } = await adminClient
        .from("orders")
        .insert({
          employee_id: user.id,
          customer_id: payload.customerId ?? null,
          status: payload.status,
          order_type: payload.orderType,
        })
        .select()
        .single();

      if (orderError || !orderRow) {
        return json({ error: orderError?.message || "Order failed" }, 400);
      }

      if (payload.items?.length > 0) {
        const lineItems = payload.items.map((item: any) => ({
          order_id: orderRow.id,
          product_id: Number(item.productId),
          quantity: item.quantity,
          unit_price: item.unitPrice,
        }));
        await adminClient.from("order_items").insert(lineItems);
      }

      return json({ data: orderRow });
    }

    case "update_order_status": {
      const { error } = await adminClient
        .from("orders")
        .update({ status: payload.status })
        .eq("id", payload.id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    default:
      return json({ error: "Unknown action" }, 400);
  }
}
