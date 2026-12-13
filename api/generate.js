
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  const { prompt, aspect_ratio, duration } = req.body || {};

  if (
    typeof prompt !== "string" ||
    !prompt.trim() ||
    prompt.length > 2000
  ) {
    return res.status(400).json({
      error: "Enter a valid prompt (maximum 2000 characters)."
    });
  }

  if (!["16:9", "9:16"].includes(aspect_ratio)) {
    return res.status(400).json({
      error: "Invalid aspect ratio."
    });
  }

  if (!["5", "10"].includes(String(duration))) {
    return res.status(400).json({
      error: "Invalid video duration."
    });
  }

  // DEMO MODE: Works without a paid video API.
  if (process.env.DEMO_MODE === "true") {
    return res.status(200).json({
      demo: true,
      video_url:
        "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
    });
  }

  // REAL API CONFIGURATION:
  // Add your provider's endpoint and key in Vercel Environment Variables.
  const endpoint = process.env.VIDEO_API_ENDPOINT;
  const apiKey = process.env.VIDEO_API_KEY;

  if (!endpoint || !apiKey) {
    return res.status(503).json({
      error: "Video API is not configured. Please enable demo mode or configure your API."
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);

  try {
    // Generic API contract:
    // Your provider must accept this request structure,
    // or you must adapt this section to its documentation.
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        prompt: prompt.trim(),
        aspect_ratio,
        duration: String(duration)
      }),
      signal: controller.signal
    });

    if (response.status === 401 || response.status === 403) {
      return res.status(502).json({
        error: "The video provider rejected the API key. Check your credentials."
      });
    }

    if (response.status === 429) {
      return res.status(429).json({
        error: "API rate limit reached. Please try again later."
      });
    }

    if (!response.ok) {
      return res.status(502).json({
        error: `Video provider error (${response.status}). Check your API configuration.`
      });
    }

    const result = await response.json();

    // ADAPT THIS FIELD TO YOUR PROVIDER'S RESPONSE.
    // Expected response: { "video_url": "https://..." }
    const videoUrl = result.video_url;

    if (
      typeof videoUrl !== "string" ||
      !videoUrl.startsWith("https://")
    ) {
      return res.status(502).json({
        error: "The provider did not return a valid HTTPS video URL. Async job APIs need a polling adapter."
      });
    }

    return res.status(200).json({
      demo: false,
      video_url: videoUrl
    });

  } catch (error) {
    if (error.name === "AbortError") {
      return res.status(504).json({
        error: "The video API timed out. Please try again."
      });
    }

    return res.status(502).json({
      error: "Network error while contacting the video provider."
    });

  } finally {
    clearTimeout(timeout);
  }
}
