export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const { requireAuth } = await import("../lib/auth.js");
  if (!requireAuth(req, res)) return;

  const key = process.env.GEMINI_API_KEY;

  if (!key) {
    return res.status(500).json({
      error: "מפתח Gemini חסר"
    });
  }

  try {
    const { message, history = [] } = req.body || {};

    if (typeof message !== "string" || !message.trim() || message.length > 12000) {
      return res.status(400).json({
        error: "הודעה לא תקינה"
      });
    }

    const contents = Array.isArray(history)
      ? history.slice(-10).filter(m =>
          m && ["user", "assistant"].includes(m.role)
          && typeof m.content === "string"
        ).map(m => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content.slice(0, 8000) }]
        }))
      : [];

    contents.push({
      role: "user",
      parts: [{ text: message }]
    });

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
              text: "You are babi, a helpful multilingual AI assistant. Hebrew is your default language. Follow the user's language."
            }]
          },
          contents,
          generationConfig: {
            maxOutputTokens: 2048
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || "שגיאת חיבור"
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(p => p.text || "")
      .join("\n");

    if (!answer) {
      return res.status(502).json({
        error: "לא התקבלה תשובה"
      });
    }

    return res.status(200).json({ answer });

  } catch (error) {
    return res.status(500).json({
      error: "שגיאה במנוע של babi"
    });
  }
}