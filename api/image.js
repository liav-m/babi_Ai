import { requireAuth } from "../lib/auth.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  if (!requireAuth(req, res)) return;

  const prompt = req.body?.prompt;
  const key = process.env.POLLINATIONS_API_KEY;

  if (typeof prompt !== "string" ||
      !prompt.trim() || prompt.length > 2000) {
    return res.status(400).json({
      error: "יש להזין תיאור תמונה תקין"
    });
  }

  if (!key) {
    return res.status(503).json({
      error: "מנוע התמונות עדיין לא מחובר"
    });
  }

  try {
    const url =
      "https://gen.pollinations.ai/image/" +
      encodeURIComponent(prompt) +
      "?model=black-forest-labs/flux.1-schnell" +
      "&width=768&height=768&safe=true";

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${key}`
      },
      signal: AbortSignal.timeout(45000)
    });

    if (!response.ok) {
      return res.status(502).json({
        error: "שירות התמונות אינו זמין כרגע"
      });
    }

    const type = response.headers.get("content-type");

    if (!type?.startsWith("image/")) {
      return res.status(502).json({
        error: "לא התקבלה תמונה"
      });
    }

    const image = Buffer.from(
      await response.arrayBuffer()
    );

    res.setHeader("Content-Type", type);
    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(image);

  } catch {
    return res.status(500).json({
      error: "שגיאה ביצירת התמונה"
    });
  }
}