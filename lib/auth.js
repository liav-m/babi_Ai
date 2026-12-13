import { createHmac, timingSafeEqual } from "node:crypto";

export function setSession(req, res) {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET missing");
  }

  const payload = Buffer.from(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 604800
    })
  ).toString("base64url");

  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const token = payload + "." + signature;

  res.setHeader(
    "Set-Cookie",
    `babi_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=604800`
  );
}

export function isAuthed(req) {
  try {
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) return false;

    const cookies = req.headers.cookie || "";

    const session = cookies
      .split(";")
      .map(x => x.trim())
      .find(x => x.startsWith("babi_session="));

    if (!session) return false;

    const [payload, signature] = session
      .slice("babi_session=".length)
      .split(".");

    if (!payload || !signature) return false;

    const expected = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const a = Buffer.from(signature);
    const b = Buffer.from(expected);

    if (a.length !== b.length) return false;
    if (!timingSafeEqual(a, b)) return false;

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );

    return data.exp > Date.now() / 1000;

  } catch {
    return false;
  }
}

export function requireAuth(req, res) {
  if (isAuthed(req)) return true;

  res.status(401).json({
    error: "יש להתחבר ל-babi תחילה"
  });

  return false;
}

export function clearSession(req, res) {
  res.setHeader(
    "Set-Cookie",
    "babi_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
  );
}