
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
              text: "Translate the user's image description into a precise English image generation prompt. Preserve all requested objects, brands, colors, quantities, positions, backgrounds and styles. Preserve any requested visible text exactly. Do not invent unwanted details. Return only the improved prompt."
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: prompt }]
          }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 700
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

    return improved?.slice(0, 3000) || prompt;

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
      error: "מנוע התמונות עדיין לא מחובר"
    });
  }

  try {
    const improved = await improvePrompt(prompt);

    const url =
      "https://gen.pollinations.ai/image/" +
      encodeURIComponent(improved) +
      "?model=black-forest-labs/flux.1-schnell" +
      "&width=768&height=768&safe=true";

    const response = await fetch(url, {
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

      if (response.status === 429) {
        return res.status(429).json({
          error: "הגעת למגבלת השימוש"
        });
      }

      return res.status(502).json({
        error: "מנוע התמונות אינו זמין כרגע"
      });
    }

    const type = response.headers.get("content-type");

    if (!type?.startsWith("image/")) {
      return res.status(502).json({
        error: "לא התקבלה תמונה תקינה"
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
