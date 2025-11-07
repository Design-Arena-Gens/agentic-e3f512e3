"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Mode = "image" | "video";

export default function GeneratorForm() {
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<Mode>("image");
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [improved, setImproved] = useState<string>("");
  const [imageDataUrl, setImageDataUrl] = useState<string>("");
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [predictionId, setPredictionId] = useState<string>("");
  const [isWorking, setIsWorking] = useState(false);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const disabled = useMemo(() => isWorking || prompt.trim().length === 0, [isWorking, prompt]);

  const resetOutputs = useCallback(() => {
    setImageDataUrl("");
    setVideoUrl("");
    setPredictionId("");
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStatus("Improving prompt with GPT?");
    setIsWorking(true);
    resetOutputs();

    try {
      const improveRes = await fetch("/api/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, mode }),
      });
      const improveJson = await improveRes.json();
      if (!improveRes.ok) throw new Error(improveJson.error || "Failed to improve prompt");
      const improvedPrompt: string = improveJson.improvedPrompt || prompt;
      setImproved(improvedPrompt);

      if (mode === "image") {
        setStatus("Generating image?");
        const imgRes = await fetch("/api/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: improvedPrompt, size: "1024x1024" }),
        });
        const imgJson = await imgRes.json();
        if (!imgRes.ok) throw new Error(imgJson.error || "Image generation failed");
        setImageDataUrl(`data:image/png;base64,${imgJson.base64}`);
        setStatus("Image generated successfully.");
      } else {
        setStatus("Starting video generation?");
        const startRes = await fetch("/api/video/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: improvedPrompt }),
        });
        const startJson = await startRes.json();
        if (!startRes.ok) throw new Error(startJson.error || "Video start failed");
        const id: string = startJson.id;
        setPredictionId(id);
        setStatus("Video rendering? this can take 30-90s.");
        pollRef.current = setInterval(async () => {
          try {
            const sRes = await fetch(`/api/video/status?id=${encodeURIComponent(id)}`);
            const sJson = await sRes.json();
            if (!sRes.ok) throw new Error(sJson.error || "Polling failed");
            if (sJson.status === "succeeded") {
              if (pollRef.current) {
                clearInterval(pollRef.current);
                pollRef.current = null;
              }
              const out: string | string[] = sJson.output;
              const url = Array.isArray(out) ? out[0] : out;
              setVideoUrl(url);
              setStatus("Video ready.");
              setIsWorking(false);
            } else if (sJson.status === "failed" || sJson.status === "canceled") {
              if (pollRef.current) {
                clearInterval(pollRef.current);
                pollRef.current = null;
              }
              throw new Error(sJson.error || `Video ${sJson.status}`);
            } else {
              // still running
            }
          } catch (err: any) {
            if (pollRef.current) {
              clearInterval(pollRef.current);
              pollRef.current = null;
            }
            setError(err?.message || "Polling error");
            setStatus("");
            setIsWorking(false);
          }
        }, 3000);
      }
    } catch (err: any) {
      setError(err?.message || "Unexpected error");
      setStatus("");
      setIsWorking(false);
    } finally {
      if (mode === "image") setIsWorking(false);
    }
  }, [prompt, mode, resetOutputs]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  return (
    <div className="container">
      <div className="card">
        <h1 className="h1">Agentic Media Generator <span className="badge">Image & Video</span></h1>
        <p className="sub">Enter a prompt, we improve it via GPT, then generate media according to your selected mode.</p>

        <form className="grid" onSubmit={handleSubmit}>
          <div className="grid">
            <label htmlFor="prompt">Prompt</label>
            <textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g., A serene watercolor landscape with mountains at sunrise" />
          </div>

          <div className="row">
            <div className="grid">
              <label htmlFor="mode">Mode</label>
              <select id="mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>
            <div className="grid" style={{ alignItems: "end" }}>
              <button className="button" type="submit" disabled={disabled}>
                {isWorking ? (<span><span className="loader" /> Generating?</span>) : (mode === "image" ? "Generate Image" : "Generate Video")}
              </button>
            </div>
          </div>
        </form>

        {!!status && <p className="success" style={{ marginTop: 12 }}>{status}</p>}
        {!!error && <p className="error" style={{ marginTop: 12 }}>{error}</p>}

        {!!improved && (
          <div className="result">
            <label>Improved Prompt</label>
            <div className="card" style={{ padding: 12 }}>
              <small>{improved}</small>
            </div>
          </div>
        )}

        {!!imageDataUrl && (
          <div className="result">
            <label>Image Result</label>
            <img src={imageDataUrl} alt="Generated" style={{ width: "100%", borderRadius: 12, border: "1px solid #e2e8f0" }} />
          </div>
        )}

        {!!videoUrl && (
          <div className="result">
            <label>Video Result</label>
            <video src={videoUrl} controls style={{ width: "100%", borderRadius: 12, border: "1px solid #e2e8f0" }} />
            <div style={{ marginTop: 8 }}>
              <small>Prediction ID: {predictionId}</small>
            </div>
          </div>
        )}

        <hr />
        <small>
          Requires environment variables: <code>OPENAI_API_KEY</code> for prompt improvement and image generation, and <code>REPLICATE_API_TOKEN</code> for video generation.
          When keys are missing, the app will still render but generation will be disabled.
        </small>
      </div>
    </div>
  );
}
