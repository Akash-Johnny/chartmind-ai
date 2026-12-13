export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Use POST for chart analysis." }, { status: 405 });
  }

  const apiKey = Netlify.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    return Response.json({
      error: "AI analysis is not configured yet. The site owner must add OPENAI_API_KEY in Netlify environment variables, then redeploy."
    }, { status: 503 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "The request body must be valid JSON." }, { status: 400 });
  }

  const image = body?.image;
  if (typeof image !== "string" || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return Response.json({ error: "Please provide a PNG, JPG, or WEBP chart image." }, { status: 400 });
  }
  if (image.length > 5_600_000) {
    return Response.json({ error: "That image is too large. Please use an image smaller than 4 MB." }, { status: 413 });
  }

  const prompt = `You are ChartMind AI, an educational chart-literacy tutor. Analyze only what is visibly legible in this image. The purpose is learning chart concepts, not making financial decisions.

Return a concise, well-organized study report with these headings:
1. What is visible — chart type, visible labels, timeframe or asset only if clearly readable.
2. Structure observations — describe visible sequences, ranges, swing highs/lows, or candle patterns cautiously. Say when details are unclear.
3. Learning concepts — explain up to three relevant concepts the learner can study, such as trend, support/resistance as approximate zones, volume, or indicator interpretation. Only mention concepts actually visible or reasonably relevant.
4. What cannot be concluded — list uncertainty, missing context, image-quality limits, and why this image cannot establish what happens next.
5. Vocabulary — explain up to three terms in plain language.

Important safety and accuracy rules:
- Do not provide buy/sell/hold recommendations, trading signals, entry/exit points, price targets, forecasts, or instructions for placing trades.
- Do not tell the user what financial action to take or imply that any pattern guarantees an outcome.
- Never invent ticker symbols, prices, indicator values, timeframe, or labels. If unreadable, say so.
- Distinguish visual observations from general educational explanations.
- Use neutral, beginner-friendly language. Mention that chart patterns are uncertain and historical visuals do not predict future results.
- If the image is not a chart, say that clearly and explain that you can only help with chart literacy.`;

  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        max_output_tokens: 900,
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            { type: "input_image", image_url: image, detail: "high" }
          ]
        }]
      })
    });

    const data = await upstream.json();
    if (!upstream.ok) {
      console.error("OpenAI API error:", upstream.status, data?.error?.message || "Unknown error");
      return Response.json({
        error: upstream.status === 401
          ? "The server API key was rejected. Check the OPENAI_API_KEY value in Netlify."
          : "The AI service could not complete the analysis. Please try again later."
      }, { status: upstream.status === 429 ? 429 : 502 });
    }

    const text = (data.output || [])
      .filter(item => item.type === "message")
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n")
      .trim();

    if (!text) {
      return Response.json({ error: "The AI returned an empty result. Please try a clearer chart image." }, { status: 502 });
    }
    return Response.json({ analysis: text });
  } catch (error) {
    console.error("Chart analysis request failed:", error);
    return Response.json({ error: "A connection problem interrupted the analysis. Please try again." }, { status: 502 });
  }
};
