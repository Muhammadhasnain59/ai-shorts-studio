import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { scenes } = await req.json();

    if (!scenes || !Array.isArray(scenes) || scenes.length === 0) {
      return new Response(
        JSON.stringify({ error: "Scenes array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const images: { sceneIndex: number; imageBase64: string }[] = [];

    // Generate images sequentially to avoid rate limits
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const prompt = `${scene.imagePrompt}. Vertical 9:16 aspect ratio, cinematic lighting, high quality, photorealistic, suitable for short-form video content. No text or watermarks.`;

      console.log(`Generating image for scene ${i + 1}/${scenes.length}`);

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3.1-flash-image-preview",
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          modalities: ["image", "text"],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`Image generation failed for scene ${i + 1}:`, response.status, errText);
        // Use a placeholder for failed scenes
        images.push({ sceneIndex: i, imageBase64: "" });
        continue;
      }

      const data = await response.json();
      const imageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url || "";

      // Extract base64 data from data URI
      const base64Data = imageUrl.startsWith("data:")
        ? imageUrl.split(",")[1] || ""
        : "";

      images.push({ sceneIndex: i, imageBase64: base64Data });
      console.log(`Scene ${i + 1} image generated (${base64Data.length} chars)`);
    }

    return new Response(
      JSON.stringify({ images }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("generate-scene-images error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
