import { requireAuth } from "../lib/auth.js";

function improvePrompt(userPrompt) {
  const clean = userPrompt.trim();

  return [
    clean + ".",
    "Create an ultra photorealistic image.",
    "Highest quality, premium quality, extremely detailed, sharp focus.",
    "Professional photography, realistic lighting, cinematic lighting, realistic shadows and reflections.",
    "Lifelike textures, natural colors, high dynamic range, highly realistic materials.",
    "Accurate anatomy, natural proportions, believable details, polished final result.",
    "Not cartoon, not anime, not illustration, not painting, not low quality, not blurry.",
    "Make it look real, visually impressive, and as realistic as possible."
  ].join(" ");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  if (!requireAuth(req, res)) return;

  const prompt = req.body?.prompt;
  const key = process.env.POLLINATIONS_API_KEY;

  if (typeof prompt !== "string" || !prompt.trim() || prompt.trim().length < 3) {
    return res.status(400).json({
      error: "יש להזין תיאור תמונה תקין"
    });
  }

  if (!key) {
    return res.status(503).json({
      error: "מנוע התמונות עדיין לא מחובר"
    });
  }

  const improved = improvePrompt(prompt);

  try {
    const params = new URLSearchParams({
      model: "black-forest-labs/flux.1-dev",
      width: "1344",
      height: "1344",
      enhance: "true",
      nologo: "true",
      private: "true"
    });

    const url =
      `https://image.pollinations.ai/prompt/${encodeURIComponent(improved)}?${params.toString()}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${key}`
      }
    });

    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).json({
        error: "שגיאה ביצירת תמונה",
        details: text
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader(
      "Content-Type",
      response.headers.get("content-type") || "image/png"
    );
    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(buffer);
  } catch (error) {
    return res.status(500).json({
      error: "שגיאה פנימית ביצירת תמונה",
      details: error?.message || "Unknown error"
    });
  }
}