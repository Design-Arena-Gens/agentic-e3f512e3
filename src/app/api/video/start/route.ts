import { NextRequest } from "next/server";
import Replicate from "replicate";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { prompt } = (await req.json()) as { prompt?: string };
    if (!prompt || typeof prompt !== "string") {
      return Response.json({ error: "Missing prompt" }, { status: 400 });
    }

    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) {
      return Response.json({ error: "REPLICATE_API_TOKEN is not configured" }, { status: 400 });
    }

    const replicate = new Replicate({ auth: token });

    // Pika 1.5 text-to-video on Replicate
    const prediction = await replicate.predictions.create({
      model: "pika-labs/pika-1.5",
      input: { prompt },
    } as any);

    return Response.json({ id: prediction.id });
  } catch (err: any) {
    return Response.json({ error: err?.message || "Video start failed" }, { status: 500 });
  }
}
