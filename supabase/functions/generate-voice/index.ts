import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode as base64Encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Voice mapping
const VOICE_MAP: Record<string, string> = {
  "male-deep": "onwK4e9ZLuTAKqWW03F9",     // Daniel
  "female-soft": "EXAVITQu4vr4xnSDxMaL",    // Sarah
  "energetic": "IKne3meq5aSn9XLyUdCD",       // Charlie
  "storytelling": "JBFqnCBsd6RMkjVDRZzb",    // George
};

// Optimize script for natural voiceover
function optimizeForVoice(text: string): string {
  let optimized = text;
  // Add pauses after short punchy sentences
  optimized = optimized.replace(/\.\s+/g, "... ");
  // Add pause after question marks
  optimized = optimized.replace(/\?\s+/g, "?... ");
  // Add slight pause after colons
  optimized = optimized.replace(/:\s+/g, ":... ");
  // Remove excessive dots
  optimized = optimized.replace(/\.{4,}/g, "...");
  return optimized.trim();
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { hook, mainContent, endingCta, voiceType } = await req.json();

    if (!hook && !mainContent && !endingCta) {
      return new Response(JSON.stringify({ error: "Script content is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    if (!ELEVENLABS_API_KEY) {
      throw new Error("ELEVENLABS_API_KEY is not configured");
    }

    // Combine and optimize script
    const rawScript = [hook, mainContent, endingCta].filter(Boolean).join("\n\n");
    const optimizedScript = optimizeForVoice(rawScript);

    const voiceId = VOICE_MAP[voiceType || "male-deep"] || VOICE_MAP["male-deep"];

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: optimizedScript,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.4,
            similarity_boost: 0.75,
            style: 0.5,
            use_speaker_boost: true,
            speed: 1.0,
          },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs API error:", response.status, errorText);

      if (response.status === 401) {
        return new Response(
          JSON.stringify({ error: "ElevenLabs API key is invalid. Please reconnect." }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw new Error(`ElevenLabs API error [${response.status}]`);
    }

    const audioBuffer = await response.arrayBuffer();
    const audioBase64 = base64Encode(audioBuffer);

    return new Response(
      JSON.stringify({ audioContent: audioBase64 }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("generate-voice error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
