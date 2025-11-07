import { NextRequest } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { prompt, mode } = (await req.json()) as { prompt?: string; mode?: string };
    if (!prompt || typeof prompt !== "string") {
      return Response.json({ error: "Missing prompt" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      // Graceful fallback: return original prompt
      return Response.json({ improvedPrompt: prompt });
    }

    const openai = new OpenAI({ apiKey });

    const system = `You are a world-class prompt engineer for generative media. Improve user prompts for ${mode === "video" ? "text-to-video" : "text-to-image"} generation. Be concise but richly descriptive. Include style, lighting, composition, and key attributes. Avoid unsafe or copyrighted content. Output only the improved prompt.`;
    const user = `Original prompt: \n${prompt}`;

    const resp = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.8,
    });

    const improvedPrompt = resp.choices?.[0]?.message?.content?.trim?.() || prompt;

    return Response.json({ improvedPrompt });
  } catch (err: any) {
    return Response.json({ error: err?.message || "Failed to improve prompt" }, { status: 500 });
  }
}
