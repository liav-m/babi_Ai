
import { requireAuth } from "../lib/auth.js";

async function improvePrompt(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return prompt;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `
You are BABI's professional photography
and image generation specialist.

Translate the user's request into precise
English while preserving every detail.

Default style: authentic photorealistic
professional photography.

For people:
Natural skin texture, visible pores,
realistic eyes, natural facial expressions,
accurate anatomy and proportions.
Avoid plastic skin and excessive retouching.

For vehicles:
Preserve the exact brand, model, generation,
color and requested modifications.
Accurate bodywork, realistic paint,
natural reflections, believable materials.

For landscapes:
Natural atmospheric perspective,
realistic sunlight, detailed textures,
balanced exposure and realistic colors.

For products:
Professional product photography,
accurate materials and geometry,
realistic shadows and fine details.

Use natural lighting, physically believable
reflections, realistic depth of field,
balanced contrast and fine photographic
detail where appropriate.

Avoid excessive HDR, artificial glow,
oversaturation and unrealistic effects.

If the user requests illustration,
anime, cartoon or another artistic style,
respect that style instead.

Do not invent unwanted objects.
Preserve requested visible text exactly.
Return only the final English image prompt.
`
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 800
          }
        }),
        signal: AbortSignal.timeout(12000)
      }
    );

    if (!response.ok) return prompt;

    const data = await response.json();

    const improved = data.candidates?.[0]
      ?.content?.parts
      ?.map(p => p.text || "")
      .join(" ")
      .trim();

    return improved?.slice(0, 2500) || prompt;

  } catch {
    return prompt;
  }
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

  if (
    typeof prompt !== "string" ||
    !prompt.trim() ||
    prompt.length > 2000
  ) {
    return res.status(400).json({
      error: "יש להזין תיאור תמונה תקין"
    });
  }

  if (!key) {
    return res.status(503).json({
      error: "מנוע התמונות אינו מחובר"
    });
  }

  try {

    const improved = await improvePrompt(prompt);

    const params = new URLSearchParams({
      model: "tongyi-mai/z-image-turbo",
      width: "1024",
      height: "1024",
      seed: String(
        Math.floor(Math.random() * 1000000000)
      ),
      safe: "true"
    });

    const url =
      "https://gen.pollinations.ai/image/" +
      encodeURIComponent(improved) +
      "?" + params.toString();

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${key}`
      },
      signal: AbortSignal.timeout(45000)
    });

    if (!response.ok) {

      if (response.status === 402) {
        return res.status(402).json({
          error: "קרדיט התמונות נגמר"
        });
      }

      if (response.status === 403) {
        return res.status(403).json({
          error: "אין הרשאה מתאימה למודל"
        });
      }

      if (response.status === 429) {
        return res.status(429).json({
          error: "הגעת למגבלת השימוש"
        });
      }

      return res.status(502).json({
        error: "מנוע התמונות אינו זמין כרגע"
      });
    }

    const type =
      response.headers.get("content-type");

    if (!type?.startsWith("image/")) {
      return res.status(502).json({
        error: "לא התקבלה תמונה תקינה"
      });
    }

    const buffer = Buffer.from(
      await response.arrayBuffer()
    );

    res.setHeader("Content-Type", type);
    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(buffer);

  } catch {
    return res.status(500).json({
      error: "שגיאה ביצירת התמונה"
    });
  }
}
