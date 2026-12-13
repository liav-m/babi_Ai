import { createHash, timingSafeEqual } from "node:crypto";
import { setSession } from "../lib/auth.js";

export default function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const expected = process.env.BABI_ACCESS_PASSWORD;
  const password = req.body?.password;

  if (!expected || expected.length < 12) {
    return res.status(503).json({
      error: "חסרה הגדרת סיסמה תקינה בשרת"
    });
  }

  if (typeof password !== "string") {
    return res.status(400).json({
      error: "יש להזין סיסמה"
    });
  }

  const a = createHash("sha256")
    .update(password).digest();

  const b = createHash("sha256")
    .update(expected).digest();

  if (!timingSafeEqual(a, b)) {
    return res.status(401).json({
      error: "סיסמה שגויה"
    });
  }

  try {
    setSession(req, res);
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(500).json({
      error: "שגיאה בהתחברות"
    });
  }
}