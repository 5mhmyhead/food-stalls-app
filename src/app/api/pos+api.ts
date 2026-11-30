import { createClient } from "@supabase/supabase-js";
import nodemailer from "nodemailer";

type RecoveryEntry = {
  code: string;
  expiresAt: number;
  userId: string;
  verified: boolean;
};

const globalStore = globalThis as typeof globalThis & {
  __recoveryCodes?: Map<string, RecoveryEntry>;
};

// Persists active 6-digit codes across Expo hot-reloads during development
const recoveryCodes =
  globalStore.__recoveryCodes ??
  (globalStore.__recoveryCodes = new Map<string, RecoveryEntry>());

function getEnvConfig() {
  const supabaseUrl = (
    process.env.SUPABASE_URL ??
    process.env.EXPO_PUBLIC_SUPABASE_URL ??
    "https://ppzrsbmtwfhblfzwtvlq.supabase.co"
  ).trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const gmailUser = (process.env.GMAIL_USER ?? "").trim();
  const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD ?? "").replace(
    /\s+/g,
    "",
  );

  return { supabaseUrl, serviceRoleKey, gmailUser, gmailAppPassword };
}

function getAdminClient() {
  const { supabaseUrl, serviceRoleKey } = getEnvConfig();
  if (!serviceRoleKey) {
    throw new Error("Server missing SUPABASE_SERVICE_ROLE_KEY in .env");
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function sendRecoveryEmail(toEmail: string, code: string) {
  const { gmailUser, gmailAppPassword } = getEnvConfig();
  if (!gmailUser || !gmailAppPassword) {
    throw new Error("Server missing GMAIL_USER or GMAIL_APP_PASSWORD in .env");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });

  await transporter.sendMail({
    from: `"Kawaii Count" <${gmailUser}>`,
    to: toEmail,
    subject: "Your Kawaii Count Verification Code",
    html: `
      <div style="font-family: Arial, sans-serif; color: #243759; max-width: 420px;">
        <h2 style="color: #E9698A;">Account Recovery Code</h2>
        <p>Enter this 6-digit code in the Kawaii Count app to reset your password:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #243759; background: #FBE6E2; padding: 14px 20px; border-radius: 12px; text-align: center; margin: 16px 0;">
          ${code}
        </div>
        <p style="font-size: 12px; color: #666;">This code expires in 10 minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

async function authenticate(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return { error: json({ error: "Missing authorization token" }, 401) };
  }

  const admin = getAdminClient();
  const {
    data: { user },
    error: authError,
  } = await admin.auth.getUser(token);

  if (authError || !user) {
    return { error: json({ error: "Invalid or expired session" }, 401) };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("account_type")
    .eq("id", user.id)
    .maybeSingle();

  const role = String(profile?.account_type ?? "WORKER").toUpperCase();

  return { admin, user, role };
}

export async function GET(request: Request) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const { admin } = auth;

    const url = new URL(request.url);
    const resource = url.searchParams.get("resource");

    switch (resource) {
      case "categories": {
        const { data, error } = await admin
          .from("categories")
          .select("*")
          .order("id", { ascending: true });
        if (error) return json({ error: error.message }, 400);
        return json({ data: data ?? [] });
      }

      case "products": {
        const [prodRes, catRes] = await Promise.all([
          admin
            .from("products")
            .select("*")
            .eq("availability", true)
            .order("id", { ascending: true }),
          admin.from("categories").select("id, name"),
        ]);
        if (prodRes.error) return json({ error: prodRes.error.message }, 400);
        return json({
          products: prodRes.data ?? [],
          categories: catRes.data ?? [],
        });
      }

      case "orders": {
        const [ordersRes, itemsRes, prodRes] = await Promise.all([
          admin
            .from("orders")
            .select("*")
            .order("ordered_at", { ascending: false }),
          admin.from("order_items").select("*"),
          admin.from("products").select("id, name, image_url, category_id"),
        ]);
        if (ordersRes.error)
          return json({ error: ordersRes.error.message }, 400);
        return json({
          orders: ordersRes.data ?? [],
          items: itemsRes.data ?? [],
          products: prodRes.data ?? [],
        });
      }

      case "shop_settings": {
        const { data, error } = await admin
          .from("shop_settings")
          .select("*")
          .eq("id", 1)
          .maybeSingle();
        if (error) return json({ error: error.message }, 400);
        return json({ data });
      }

      case "profiles": {
        const { data, error } = await admin.from("profiles").select("*");
        if (error) return json({ error: error.message }, 400);
        return json({ data: data ?? [] });
      }

      default:
        return json({ error: "Unknown resource" }, 400);
    }
  } catch (err: any) {
    return json({ error: err?.message ?? "Server error" }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, payload } = body ?? {};

    // 1. Validate any user's email in DB & send a random 6-digit code
    if (action === "send_recovery_code" || action === "check_email") {
      const email = String(payload?.email ?? "")
        .trim()
        .toLowerCase();
      if (!email) {
        return json(
          { exists: false, error: "please enter your email address." },
          400,
        );
      }

      const admin = getAdminClient();

      const { data: usersData, error: listError } =
        await admin.auth.admin.listUsers({ perPage: 1000 });

      if (listError) {
        return json({ exists: false, error: listError.message }, 500);
      }

      const matchedUser = (usersData?.users ?? []).find(
        (u) => (u.email ?? "").toLowerCase() === email,
      );

      if (!matchedUser) {
        return json({ exists: false, error: "cannot find email" }, 404);
      }

      if (action === "check_email") {
        return json({ exists: true });
      }

      const array = new Uint32Array(1);
      globalThis.crypto.getRandomValues(array);
      const randomCode = String(100000 + (array[0] % 900000));

      recoveryCodes.set(email, {
        code: randomCode,
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
        userId: matchedUser.id,
        verified: false,
      });

      await sendRecoveryEmail(email, randomCode);
      return json({ ok: true });
    }

    // 2. Verify the 6-digit code entered on verify.tsx
    if (action === "verify_recovery_code") {
      const email = String(payload?.email ?? "")
        .trim()
        .toLowerCase();
      const code = String(payload?.code ?? "").trim();

      const entry = recoveryCodes.get(email);
      if (!entry) {
        return json(
          { error: "no verification code requested. please resend." },
          400,
        );
      }
      if (Date.now() > entry.expiresAt) {
        recoveryCodes.delete(email);
        return json({ error: "code expired. please request a new one." }, 400);
      }
      if (entry.code !== code) {
        return json({ error: "invalid verification code." }, 400);
      }

      entry.verified = true;
      return json({ ok: true });
    }

    // 3. Reset password for that specific userId once code is verified
    if (action === "reset_password_with_code") {
      const email = String(payload?.email ?? "")
        .trim()
        .toLowerCase();
      const password = String(payload?.password ?? "");

      const entry = recoveryCodes.get(email);
      if (!entry || !entry.verified || Date.now() > entry.expiresAt) {
        return json(
          { error: "verification expired. please request a new code." },
          400,
        );
      }
      if (password.length < 8) {
        return json({ error: "password must be at least 8 characters." }, 400);
      }

      const admin = getAdminClient();
      const { error: updateErr } = await admin.auth.admin.updateUserById(
        entry.userId,
        { password },
      );

      if (updateErr) {
        return json({ error: updateErr.message }, 400);
      }

      recoveryCodes.delete(email);
      return json({ ok: true });
    }

    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const { admin, user, role } = auth;
    const isAdmin = role === "ADMIN";

    switch (action) {
      case "save_category": {
        if (!isAdmin)
          return json({ error: "Forbidden: ADMIN role required" }, 403);
        const { id, name, icon } = payload;
        if (id) {
          const { data, error } = await admin
            .from("categories")
            .update({ name, icon })
            .eq("id", id)
            .select()
            .single();
          if (error) return json({ error: error.message }, 400);
          return json({ data });
        } else {
          const { data, error } = await admin
            .from("categories")
            .insert({ name, icon, created_by: user.id })
            .select()
            .single();
          if (error) return json({ error: error.message }, 400);
          return json({ data });
        }
      }

      case "delete_category": {
        if (!isAdmin)
          return json({ error: "Forbidden: ADMIN role required" }, 403);
        const { error } = await admin
          .from("categories")
          .delete()
          .eq("id", payload.id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      case "save_product": {
        if (!isAdmin)
          return json({ error: "Forbidden: ADMIN role required" }, 403);
        const { id, fields } = payload;
        if (id) {
          const { data, error } = await admin
            .from("products")
            .update(fields)
            .eq("id", id)
            .select()
            .single();
          if (error) return json({ error: error.message }, 400);
          return json({ data });
        } else {
          const { data, error } = await admin
            .from("products")
            .insert({ ...fields, created_by: user.id })
            .select()
            .single();
          if (error) return json({ error: error.message }, 400);
          return json({ data });
        }
      }

      case "update_stock": {
        const { error } = await admin
          .from("products")
          .update({ stock: payload.stock })
          .eq("id", payload.id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      case "archive_product": {
        if (!isAdmin)
          return json({ error: "Forbidden: ADMIN role required" }, 403);
        const { error } = await admin
          .from("products")
          .update({ availability: false })
          .eq("id", payload.id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      case "create_order": {
        const { customerId, status, orderType, items } = payload;
        const { data: orderRow, error: orderError } = await admin
          .from("orders")
          .insert({
            employee_id: user.id,
            customer_id: customerId ?? null,
            status,
            order_type: orderType,
          })
          .select()
          .single();

        if (orderError || !orderRow) {
          return json(
            { error: orderError?.message ?? "Failed to create order" },
            400,
          );
        }

        if (Array.isArray(items) && items.length > 0) {
          const itemRows = items.map((item: any) => ({
            order_id: orderRow.id,
            product_id: Number(item.productId),
            quantity: item.quantity,
            unit_price: item.unitPrice,
          }));
          const { error: itemsError } = await admin
            .from("order_items")
            .insert(itemRows);
          if (itemsError) {
            return json({ error: itemsError.message }, 400);
          }
        }

        return json({ data: orderRow });
      }

      case "update_order_status": {
        const { error } = await admin
          .from("orders")
          .update({ status: payload.status })
          .eq("id", payload.id);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }

      default:
        return json({ error: "Unknown action" }, 400);
    }
  } catch (err: any) {
    return json({ error: err?.message ?? "Server error" }, 500);
  }
}
