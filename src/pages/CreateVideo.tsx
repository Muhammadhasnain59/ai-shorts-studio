import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2, Copy, RefreshCw, Sparkles, Film, ClipboardCopy,
  Mic, Play, Pause, Download, Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface ScriptResult {
  hook: string;
  mainContent: string;
  endingCta: string;
}

interface Scene {
  title: string;
  text: string;
  imagePrompt: string;
}

const categories = ["Viral Facts", "Money", "Story", "Education", "Controversial"];
const tones = ["Viral", "Emotional", "Engaging", "Professional"];
const voiceTypes = [
  { value: "male-deep", label: "Male (Deep)" },
  { value: "female-soft", label: "Female (Soft)" },
  { value: "energetic", label: "Energetic" },
  { value: "storytelling", label: "Storytelling" },
];
const languages = [
  { value: "en", label: "English" },
  { value: "ur", label: "Urdu" },
];

export default function CreateVideo() {
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("Viral Facts");
  const [tone, setTone] = useState("Viral");
  const [loading, setLoading] = useState(false);
  const [script, setScript] = useState<ScriptResult | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [scenesLoading, setScenesLoading] = useState(false);

  // Voiceover state
  const [voiceType, setVoiceType] = useState("male-deep");
  const [language, setLanguage] = useState("en");
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const generate = async () => {
    if (!topic.trim()) {
      toast.error("Please enter a video topic");
      return;
    }
    setLoading(true);
    setScript(null);
    setScenes([]);
    setAudioUrl(null);

    try {
      const { data, error } = await supabase.functions.invoke("generate-script", {
        body: { topic, category, tone },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const result: ScriptResult = {
        hook: data.hook,
        mainContent: data.mainContent,
        endingCta: data.endingCta,
      };
      setScript(result);
      toast.success("Script generated successfully!");
      generateScenes(result);
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate script");
    } finally {
      setLoading(false);
    }
  };

  const generateScenes = async (scriptData?: ScriptResult) => {
    const s = scriptData || script;
    if (!s) return;
    setScenesLoading(true);
    setScenes([]);
    const fullScript = `Hook: ${s.hook}\n\n${s.mainContent}\n\nCTA: ${s.endingCta}`;
    try {
      const { data, error } = await supabase.functions.invoke("generate-scenes", {
        body: { script: fullScript },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setScenes(data.scenes || []);
      toast.success("Scenes generated!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate scenes");
    } finally {
      setScenesLoading(false);
    }
  };

  const generateVoice = async () => {
    if (!script) return;
    setVoiceLoading(true);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-voice`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            hook: script.hook,
            mainContent: script.mainContent,
            endingCta: script.endingCta,
            voiceType,
          }),
        }
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `Voice generation failed (${response.status})`);
      }

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const url = `data:audio/mpeg;base64,${data.audioContent}`;
      setAudioUrl(url);
      toast.success("Voiceover generated!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate voiceover");
    } finally {
      setVoiceLoading(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleDownload = () => {
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `voiceover-${Date.now()}.mp3`;
    a.click();
  };

  const formatTime = (t: number) => {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  const copyScript = () => {
    if (!script) return;
    const text = `Hook:\n${script.hook}\n\nMain Content:\n${script.mainContent}\n\nEnding CTA:\n${script.endingCta}`;
    copyToClipboard(text, "Script");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Create Video</h1>
        <p className="text-muted-foreground">Generate an AI-powered script for your next viral short.</p>
      </div>

      {/* Input Card */}
      <div className="rounded-xl border bg-card p-6 shadow-card space-y-5">
        <div className="space-y-2">
          <Label htmlFor="topic">Video Topic</Label>
          <Input
            id="topic"
            placeholder="Enter your video topic (e.g. How to make money online with AI)"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="h-12 text-base"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => (<SelectItem key={c} value={c}>{c}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Tone</Label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {tones.map((t) => (<SelectItem key={t} value={t}>{t}</SelectItem>))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={generate} disabled={loading} variant="hero" className="w-full h-11">
          {loading ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating…</>
          ) : (
            <><Sparkles className="mr-2 h-4 w-4" /> Generate Script</>
          )}
        </Button>
      </div>

      {/* Script Loading skeleton */}
      {loading && (
        <div className="rounded-xl border bg-card p-6 shadow-card space-y-4 animate-pulse">
          <div className="h-4 w-24 rounded bg-muted" />
          <div className="space-y-2"><div className="h-3 w-full rounded bg-muted" /><div className="h-3 w-3/4 rounded bg-muted" /></div>
          <div className="h-4 w-32 rounded bg-muted" />
          <div className="space-y-2"><div className="h-3 w-full rounded bg-muted" /><div className="h-3 w-5/6 rounded bg-muted" /><div className="h-3 w-2/3 rounded bg-muted" /></div>
          <div className="h-4 w-28 rounded bg-muted" />
          <div className="space-y-2"><div className="h-3 w-full rounded bg-muted" /><div className="h-3 w-1/2 rounded bg-muted" /></div>
        </div>
      )}

      {/* Script Output */}
      {script && !loading && (
        <div className="rounded-xl border bg-card p-6 shadow-card space-y-5">
          <div>
            <span className="inline-block rounded-full bg-hero-gradient px-3 py-1 text-xs font-semibold text-primary-foreground">Hook</span>
            <p className="mt-2 text-card-foreground leading-relaxed">{script.hook}</p>
          </div>
          <div className="border-t pt-4">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Main Content</span>
            <p className="mt-2 text-card-foreground leading-relaxed">{script.mainContent}</p>
          </div>
          <div className="border-t pt-4">
            <span className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Ending CTA</span>
            <p className="mt-2 text-card-foreground leading-relaxed">{script.endingCta}</p>
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={copyScript}><Copy className="mr-2 h-4 w-4" /> Copy Script</Button>
            <Button variant="secondary" onClick={generate}><RefreshCw className="mr-2 h-4 w-4" /> Regenerate</Button>
          </div>
        </div>
      )}

      {/* Scene Breakdown */}
      {(scenesLoading || scenes.length > 0) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Film className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold text-foreground">Scene Breakdown</h2>
            </div>
            {scenes.length > 0 && !scenesLoading && (
              <Button variant="secondary" size="sm" onClick={() => generateScenes()} disabled={scenesLoading}>
                <RefreshCw className="mr-2 h-3.5 w-3.5" /> Regenerate Scenes
              </Button>
            )}
          </div>
          {scenesLoading && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl border bg-card p-5 shadow-card animate-pulse space-y-3">
                  <div className="h-4 w-20 rounded bg-muted" />
                  <div className="space-y-2"><div className="h-3 w-full rounded bg-muted" /><div className="h-3 w-3/4 rounded bg-muted" /></div>
                  <div className="h-px bg-border" />
                  <div className="space-y-2"><div className="h-2.5 w-full rounded bg-muted" /><div className="h-2.5 w-5/6 rounded bg-muted" /><div className="h-2.5 w-2/3 rounded bg-muted" /></div>
                  <div className="flex gap-2"><div className="h-7 w-20 rounded bg-muted" /><div className="h-7 w-24 rounded bg-muted" /></div>
                </div>
              ))}
            </div>
          )}
          {scenes.length > 0 && !scenesLoading && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {scenes.map((scene, i) => (
                <div
                  key={i}
                  className="group rounded-xl border bg-card p-5 shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-0.5 animate-fade-in"
                  style={{ animationDelay: `${i * 0.07}s` }}
                >
                  <span className="inline-block rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{scene.title}</span>
                  <p className="mt-3 text-sm text-card-foreground leading-relaxed">{scene.text}</p>
                  <div className="mt-3 border-t pt-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Image Prompt</p>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{scene.imagePrompt}</p>
                  </div>
                  <div className="mt-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => copyToClipboard(scene.text, "Text")}>
                      <ClipboardCopy className="mr-1 h-3 w-3" /> Text
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => copyToClipboard(scene.imagePrompt, "Prompt")}>
                      <Copy className="mr-1 h-3 w-3" /> Prompt
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Voiceover Section */}
      {script && !loading && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Voiceover</h2>
          </div>

          <div className="rounded-xl border bg-card p-6 shadow-card space-y-5">
            {/* Controls */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Voice Type</Label>
                <Select value={voiceType} onValueChange={setVoiceType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {voiceTypes.map((v) => (<SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {languages.map((l) => (<SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={generateVoice} disabled={voiceLoading} variant="hero" className="w-full h-11">
              {voiceLoading ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating Voiceover…</>
              ) : (
                <><Mic className="mr-2 h-4 w-4" /> Generate Voiceover</>
              )}
            </Button>

            {/* Waveform loading animation */}
            {voiceLoading && (
              <div className="flex items-center justify-center gap-1 py-6">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-1 rounded-full bg-primary"
                    style={{
                      height: `${Math.random() * 24 + 8}px`,
                      animation: `pulse 1s ease-in-out ${i * 0.05}s infinite alternate`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Audio Player */}
            {audioUrl && !voiceLoading && (
              <div className="rounded-lg border bg-secondary/30 p-4 space-y-3 animate-fade-in">
                <audio
                  ref={audioRef}
                  src={audioUrl}
                  onLoadedMetadata={() => {
                    if (audioRef.current) setDuration(audioRef.current.duration);
                  }}
                  onTimeUpdate={() => {
                    if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
                  }}
                  onEnded={() => setIsPlaying(false)}
                />

                {/* Progress bar */}
                <div
                  className="relative h-2 w-full cursor-pointer rounded-full bg-muted"
                  onClick={(e) => {
                    if (!audioRef.current || !duration) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const pct = (e.clientX - rect.left) / rect.width;
                    audioRef.current.currentTime = pct * duration;
                  }}
                >
                  <div
                    className="absolute inset-y-0 left-0 rounded-full bg-hero-gradient transition-all duration-100"
                    style={{ width: duration ? `${(currentTime / duration) * 100}%` : "0%" }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={togglePlay}>
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                    <span className="text-sm text-muted-foreground font-mono">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={handleDownload}>
                      <Download className="mr-1 h-3.5 w-3.5" /> Download
                    </Button>
                    <Button variant="ghost" size="sm" onClick={generateVoice}>
                      <RefreshCw className="mr-1 h-3.5 w-3.5" /> Regenerate
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
