import { NextRequest } from "next/server";
import Replicate from "replicate";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) {
      return Response.json({ error: "REPLICATE_API_TOKEN is not configured" }, { status: 400 });
    }

    const replicate = new Replicate({ auth: token });
    const prediction = await replicate.predictions.get(id);

    // prediction.output is typically string | string[] of URLs
    return Response.json({ status: prediction.status, output: (prediction as any).output, error: (prediction as any).error || null });
  } catch (err: any) {
    return Response.json({ error: err?.message || "Status fetch failed" }, { status: 500 });
  }
}
