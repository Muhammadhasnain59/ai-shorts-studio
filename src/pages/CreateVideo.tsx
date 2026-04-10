import { useState } from "react";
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
import { Loader2, Copy, RefreshCw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface ScriptResult {
  hook: string;
  mainContent: string;
  endingCta: string;
}

const categories = ["Viral Facts", "Money", "Story", "Education", "Controversial"];
const tones = ["Viral", "Emotional", "Engaging", "Professional"];

export default function CreateVideo() {
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState("Viral Facts");
  const [tone, setTone] = useState("Viral");
  const [loading, setLoading] = useState(false);
  const [script, setScript] = useState<ScriptResult | null>(null);

  const generate = async () => {
    if (!topic.trim()) {
      toast.error("Please enter a video topic");
      return;
    }
    setLoading(true);
    setScript(null);

    try {
      const { data, error } = await supabase.functions.invoke("generate-script", {
        body: { topic, category, tone },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setScript({
        hook: data.hook,
        mainContent: data.mainContent,
        endingCta: data.endingCta,
      });
      toast.success("Script generated successfully!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate script");
    } finally {
      setLoading(false);
    }
  };

  const copyScript = () => {
    if (!script) return;
    const text = `Hook:\n${script.hook}\n\nMain Content:\n${script.mainContent}\n\nEnding CTA:\n${script.endingCta}`;
    navigator.clipboard.writeText(text);
    toast.success("Script copied to clipboard!");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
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
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Tone</Label>
            <Select value={tone} onValueChange={setTone}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {tones.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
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

      {/* Loading skeleton */}
      {loading && (
        <div className="rounded-xl border bg-card p-6 shadow-card space-y-4 animate-pulse">
          <div className="h-4 w-24 rounded bg-muted" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-muted" />
            <div className="h-3 w-3/4 rounded bg-muted" />
          </div>
          <div className="h-4 w-32 rounded bg-muted" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-muted" />
            <div className="h-3 w-5/6 rounded bg-muted" />
            <div className="h-3 w-2/3 rounded bg-muted" />
          </div>
          <div className="h-4 w-28 rounded bg-muted" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>
        </div>
      )}

      {/* Output */}
      {script && !loading && (
        <div className="rounded-xl border bg-card p-6 shadow-card space-y-5">
          <div>
            <span className="inline-block rounded-full bg-hero-gradient px-3 py-1 text-xs font-semibold text-primary-foreground">
              Hook
            </span>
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
            <Button variant="outline" onClick={copyScript}>
              <Copy className="mr-2 h-4 w-4" /> Copy Script
            </Button>
            <Button variant="secondary" onClick={generate}>
              <RefreshCw className="mr-2 h-4 w-4" /> Regenerate
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
