import { NextRequest } from "next/server";
import OpenAI from "openai";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { prompt, size } = (await req.json()) as { prompt?: string; size?: string };
    if (!prompt || typeof prompt !== "string") {
      return Response.json({ error: "Missing prompt" }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "OPENAI_API_KEY is not configured" }, { status: 400 });
    }

    const openai = new OpenAI({ apiKey });

    const result = await openai.images.generate({
      model: "gpt-image-1",
      prompt,
      size: size || "1024x1024",
      quality: "high",
      response_format: "b64_json",
    } as any);

    const b64 = (result as any).data?.[0]?.b64_json as string | undefined;

    if (!b64) {
      return Response.json({ error: "No image returned" }, { status: 500 });
    }

    return Response.json({ base64: b64 });
  } catch (err: any) {
    return Response.json({ error: err?.message || "Image generation failed" }, { status: 500 });
  }
}
