
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_RESET_KEY = process.env.ADMIN_RESET_KEY;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-admin-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function response(statusCode, data) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(data)
  };
}

export const handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return response(405, { error: "Method not allowed" });
  }

  if (!process.env.SUPABASE_URL ||
      !process.env.SUPABASE_SERVICE_ROLE_KEY ||
      !JWT_SECRET ||
      !ADMIN_RESET_KEY) {
    return response(500, { error: "Server configuration missing" });
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const { action, phone, password } = body;

    if (action === "register" || action === "login") {
      if (!/^\+8801\d{9}$/.test(phone || "")) {
        return response(400, {
          error: "Enter a valid Bangladesh phone number."
        });
      }

      if (typeof password !== "string" || password.length < 8) {
        return response(400, {
          error: "Password must be at least 8 characters."
        });
      }

      if (action === "register") {
        const { data: existing, error: findError } = await supabase
          .from("win222_users")
          .select("id")
          .eq("phone", phone)
          .maybeSingle();

        if (findError) throw findError;

        if (existing) {
          return response(409, {
            error: "This phone number is already registered."
          });
        }

        const password_hash = await bcrypt.hash(password, 12);

        const { data: user, error } = await supabase
          .from("win222_users")
          .insert({ phone, password_hash })
          .select("id, phone, created_at")
          .single();

        if (error) throw error;

        return response(201, {
          message: "Registration successful.",
          user
        });
      }

      const { data: user, error } = await supabase
        .from("win222_users")
        .select("*")
        .eq("phone", phone)
        .maybeSingle();

      if (error) throw error;

      if (!user) {
        return response(401, {
          error: "Account not found. Please register first."
        });
      }

      const valid = await bcrypt.compare(password, user.password_hash);

      if (!valid) {
        return response(401, { error: "Incorrect password." });
      }

      const token = jwt.sign(
        { userId: user.id, phone: user.phone },
        JWT_SECRET,
        { expiresIn: "7d" }
      );

      return response(200, {
        message: "Login successful.",
        token,
        user: {
          id: user.id,
          phone: user.phone,
          created_at: user.created_at
        }
      });
    }

    if (action === "verify") {
      const auth = event.headers.authorization || "";
      const token = auth.replace(/^Bearer\s+/i, "");

      if (!token) {
        return response(401, { error: "Login required." });
      }

      const decoded = jwt.verify(token, JWT_SECRET);

      const { data: user, error } = await supabase
        .from("win222_users")
        .select("id, phone, created_at")
        .eq("id", decoded.userId)
        .single();

      if (error || !user) {
        return response(401, { error: "Invalid session." });
      }

      return response(200, { valid: true, user });
    }

    if (action === "admin-reset") {
      if (!event.headers["x-admin-key"] ||
          event.headers["x-admin-key"] !== ADMIN_RESET_KEY) {
        return response(403, { error: "Admin access denied." });
      }

      const newPassword = body.newPassword;

      if (!/^\+8801\d{9}$/.test(phone || "") ||
          typeof newPassword !== "string" ||
          newPassword.length < 8) {
        return response(400, { error: "Invalid phone or new password." });
      }

      const password_hash = await bcrypt.hash(newPassword, 12);

      const { data: user, error } = await supabase
        .from("win222_users")
        .update({ password_hash })
        .eq("phone", phone)
        .select("id, phone")
        .maybeSingle();

      if (error) throw error;
      if (!user) {
        return response(404, { error: "User not found." });
      }

      return response(200, { message: "Password reset successful." });
    }

    return response(400, { error: "Unknown action." });

  } catch (error) {
    console.error("Authentication error:", error);
    return response(500, { error: "Server error. Please try again." });
  }
};
