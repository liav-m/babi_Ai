
import { requireAuth } from "../lib/auth.js";

const BASE = "https://apihub.agnes-ai.com";
const MODEL = "agnes-video-2.5-flash";

export default async function handler(req, res) {
  if (!["POST", "GET"].includes(req.method)) {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

if (!requireAuth(req, res)) return;
if (req.method === "GET" && req.query?.check === "1") {
  return res.status(200).json({
    free: false
  });
}

if (req.method === "POST") {
  return res.status(403).json({
    error: "טרם אומתה זכאות ליצירה בחינם"
  });
}

  const key = process.env.AGNES_API_KEY;

  if (!key) {
    return res.status(503).json({
      error: "מנוע הסרטונים עדיין לא מחובר"
    });
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`
  };

  res.setHeader("Cache-Control", "no-store");

  try {
    if (req.method === "POST") {
      const prompt = req.body?.prompt;

      if (
        typeof prompt !== "string" ||
        !prompt.trim() ||
        prompt.length > 2000
      ) {
        return res.status(400).json({
          error: "יש להזין תיאור סרטון תקין"
        });
      }

      const response = await fetch(
        `${BASE}/v1/videos`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            model: MODEL,
            prompt: prompt.trim(),
            mode: "text",
            seconds: "5",
            size: "720P",
            aspect_ratio: "16:9",
            n: 1
          }),
          signal: AbortSignal.timeout(25000)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return res.status(response.status).json({
          error: response.status === 503
            ? "מנוע הסרטונים עמוס כרגע"
            : "לא ניתן ליצור סרטון"
        });
      }

      if (!data.video_id) {
        return res.status(502).json({
          error: "לא התקבל מזהה סרטון"
        });
      }

      return res.status(200).json({
        video_id: data.video_id,
        status: data.status || "queued"
      });
    }

    const id = req.query?.video_id;

    if (
      typeof id !== "string" ||
      !id.trim() ||
      id.length > 200
    ) {
      return res.status(400).json({
        error: "מזהה סרטון לא תקין"
      });
    }

    const params = new URLSearchParams({
      video_id: id,
      model_name: MODEL
    });

    const response = await fetch(
      `${BASE}/agnesapi?${params}`,
      {
        headers,
        signal: AbortSignal.timeout(20000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "לא ניתן לבדוק את מצב הסרטון"
      });
    }

    return res.status(200).json({
      status: data.status,
      progress: data.progress,
      url: data.status === "completed"
        ? data.url
        : null
    });

  } catch {
    return res.status(500).json({
      error: "שגיאה במנוע הסרטונים של באבי"
    });
  }
}
