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
    const { script } = await req.json();

    if (!script || typeof script !== "string" || script.trim().length === 0) {
      return new Response(JSON.stringify({ error: "Script is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `Break the following short-form video script into 6 scenes.
For each scene provide:
1. Scene text (short, 1–2 lines from the script)
2. A detailed cinematic AI image prompt (realistic, high quality, engaging visuals, cinematic lighting, 4K)

You MUST respond in exactly this format:

Scene 1:
Text: [scene text]
Image Prompt: [detailed cinematic image prompt]

Scene 2:
Text: [scene text]
Image Prompt: [detailed cinematic image prompt]

Scene 3:
Text: [scene text]
Image Prompt: [detailed cinematic image prompt]

Scene 4:
Text: [scene text]
Image Prompt: [detailed cinematic image prompt]

Scene 5:
Text: [scene text]
Image Prompt: [detailed cinematic image prompt]

Scene 6:
Text: [scene text]
Image Prompt: [detailed cinematic image prompt]`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Script:\n${script}` },
          ],
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings > Workspace > Usage." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI generation failed");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    // Parse scenes
    const sceneRegex = /Scene\s*(\d+):\s*\n\s*Text:\s*([\s\S]*?)\n\s*Image Prompt:\s*([\s\S]*?)(?=Scene\s*\d+:|$)/gi;
    const scenes: { title: string; text: string; imagePrompt: string }[] = [];
    let match;

    while ((match = sceneRegex.exec(content)) !== null) {
      scenes.push({
        title: `Scene ${match[1]}`,
        text: match[2].trim(),
        imagePrompt: match[3].trim(),
      });
    }

    return new Response(
      JSON.stringify({ scenes, raw: content }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("generate-scenes error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
