import { useState, useRef, useEffect, useCallback } from "react";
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
import { Progress } from "@/components/ui/progress";
import {
  Loader2, Copy, RefreshCw, Sparkles, Film, ClipboardCopy,
  Mic, Play, Pause, Download, Volume2, Video, Clapperboard, Type,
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

interface SceneImage {
  sceneIndex: number;
  imageBase64: string;
}

type VideoStep = "idle" | "generating-images" | "syncing-voice" | "rendering" | "done";

type VideoPlatform = "youtube-shorts" | "tiktok" | "instagram-reels" | "youtube-landscape" | "instagram-square";
type CaptionStyle = "none" | "minimal" | "bold" | "karaoke" | "cinematic" | "neon";

const platformConfigs: Record<VideoPlatform, { label: string; width: number; height: number; description: string }> = {
  "youtube-shorts": { label: "YouTube Shorts", width: 1080, height: 1920, description: "9:16 Vertical" },
  "tiktok": { label: "TikTok", width: 1080, height: 1920, description: "9:16 Vertical" },
  "instagram-reels": { label: "Instagram Reels", width: 1080, height: 1920, description: "9:16 Vertical" },
  "youtube-landscape": { label: "YouTube (Landscape)", width: 1920, height: 1080, description: "16:9 Horizontal" },
  "instagram-square": { label: "Instagram Post", width: 1080, height: 1080, description: "1:1 Square" },
};

const captionStyles: Record<CaptionStyle, { label: string; description: string }> = {
  none: { label: "No Captions", description: "Clean video without text overlay" },
  minimal: { label: "Minimal", description: "Small, clean white text at bottom" },
  bold: { label: "Bold Impact", description: "Large bold centered text with shadow" },
  karaoke: { label: "Karaoke", description: "Word-by-word highlight animation" },
  cinematic: { label: "Cinematic", description: "Letterbox style with elegant serif text" },
  neon: { label: "Neon Glow", description: "Glowing text with color accent" },
};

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

const stepLabels: Record<VideoStep, string> = {
  idle: "",
  "generating-images": "Generating visuals…",
  "syncing-voice": "Syncing voiceover…",
  rendering: "Rendering video…",
  done: "Video ready!",
};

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
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Video generation state
  const [videoStep, setVideoStep] = useState<VideoStep>("idle");
  const [videoProgress, setVideoProgress] = useState(0);
  const [sceneImages, setSceneImages] = useState<SceneImage[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // New: platform & caption settings
  const [platform, setPlatform] = useState<VideoPlatform>("youtube-shorts");
  const [captionStyle, setCaptionStyle] = useState<CaptionStyle>("bold");

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [audioUrl, videoUrl]);

  const generate = async () => {
    if (!topic.trim()) {
      toast.error("Please enter a video topic");
      return;
    }
    setLoading(true);
    setScript(null);
    setScenes([]);
    setAudioUrl(null);
    setVideoUrl(null);
    setSceneImages([]);
    setVideoStep("idle");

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
    setVoiceError(null);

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
      if (data.error) {
        if (data.recoverable || data.code === "invalid_elevenlabs_key") {
          setVoiceError(data.error);
          toast.error(data.error);
          return;
        }
        throw new Error(data.error);
      }

      const url = `data:audio/mpeg;base64,${data.audioContent}`;
      setAudioUrl(url);
      toast.success("Voiceover generated!");
    } catch (err: any) {
      const message = err?.message || "Failed to generate voiceover";
      setVoiceError(message);
      toast.error(message);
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

  // ── Full Video Generation ──
  const generateSceneImages = async (): Promise<SceneImage[]> => {
    const { data, error } = await supabase.functions.invoke("generate-scene-images", {
      body: { scenes },
    });
    if (error) throw error;
    if (data?.error) throw new Error(data.error);
    return data.images || [];
  };

  const loadImage = (base64: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = `data:image/png;base64,${base64}`;
    });
  };

  // Draw caption based on selected style
  const drawCaption = (
    ctx: CanvasRenderingContext2D,
    text: string,
    title: string,
    WIDTH: number,
    HEIGHT: number,
    sceneFrame: number,
    framesPerScene: number,
    FPS: number,
    style: CaptionStyle
  ) => {
    if (style === "none") return;

    const textAlpha = Math.min(1, sceneFrame / (FPS * 0.5));
    ctx.globalAlpha = textAlpha;

    const words = text.split(" ");
    const maxWidth = WIDTH * 0.8;

    if (style === "minimal") {
      ctx.font = `500 ${Math.round(WIDTH * 0.032)}px "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const lines = wrapText(ctx, text, maxWidth);
      const lineHeight = Math.round(WIDTH * 0.045);
      const startY = HEIGHT * 0.88 - (lines.length * lineHeight) / 2;

      // Subtle background pill
      const bgPad = 16;
      const bgHeight = lines.length * lineHeight + bgPad * 2;
      const bgWidth = Math.min(maxWidth + bgPad * 3, WIDTH * 0.9);
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      roundRect(ctx, (WIDTH - bgWidth) / 2, startY - bgPad - lineHeight * 0.3, bgWidth, bgHeight, 12);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      lines.forEach((line, i) => {
        ctx.fillText(line, WIDTH / 2, startY + i * lineHeight);
      });
    } else if (style === "bold") {
      const fontSize = Math.round(WIDTH * 0.055);
      ctx.font = `900 ${fontSize}px "Impact", "Arial Black", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const lines = wrapText(ctx, text.toUpperCase(), maxWidth);
      const lineHeight = fontSize * 1.2;
      const startY = HEIGHT * 0.5 - (lines.length * lineHeight) / 2;

      lines.forEach((line, i) => {
        const y = startY + i * lineHeight;
        // Black outline
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = fontSize * 0.15;
        ctx.lineJoin = "round";
        ctx.strokeText(line, WIDTH / 2, y);
        // White fill
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, WIDTH / 2, y);
      });
    } else if (style === "karaoke") {
      const fontSize = Math.round(WIDTH * 0.048);
      ctx.font = `800 ${fontSize}px "Arial Black", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const lines = wrapText(ctx, text.toUpperCase(), maxWidth);
      const lineHeight = fontSize * 1.3;
      const startY = HEIGHT * 0.78 - (lines.length * lineHeight) / 2;

      // Background
      const bgPad = 20;
      const bgHeight = lines.length * lineHeight + bgPad * 2;
      const bgWidth = maxWidth + bgPad * 2;
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      roundRect(ctx, (WIDTH - bgWidth) / 2, startY - bgPad - lineHeight * 0.3, bgWidth, bgHeight, 16);
      ctx.fill();

      // Calculate which word is highlighted based on frame progress
      const totalWords = words.length;
      const progress = sceneFrame / framesPerScene;
      const highlightIndex = Math.floor(progress * totalWords);

      let wordIdx = 0;
      lines.forEach((line, li) => {
        const lineWords = line.split(" ");
        const y = startY + li * lineHeight;

        // Measure full line width to center
        const lineWidth = ctx.measureText(line).width;
        let x = (WIDTH - lineWidth) / 2;

        lineWords.forEach((word) => {
          const isHighlighted = wordIdx <= highlightIndex;
          ctx.fillStyle = isHighlighted ? "#facc15" : "rgba(255,255,255,0.5)";
          ctx.textAlign = "left";
          ctx.fillText(word, x, y);
          x += ctx.measureText(word + " ").width;
          wordIdx++;
        });
      });
    } else if (style === "cinematic") {
      // Letterbox bars
      const barHeight = HEIGHT * 0.08;
      ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
      ctx.fillRect(0, 0, WIDTH, barHeight);
      ctx.fillRect(0, HEIGHT - barHeight, WIDTH, barHeight);

      const fontSize = Math.round(WIDTH * 0.035);
      ctx.font = `400 italic ${fontSize}px "Georgia", "Times New Roman", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#e2e2e2";

      const lines = wrapText(ctx, text, maxWidth * 0.9);
      const lineHeight = fontSize * 1.5;
      const startY = HEIGHT - barHeight / 2 - (lines.length * lineHeight) / 2 + lineHeight * 0.3;

      lines.forEach((line, i) => {
        ctx.fillText(line, WIDTH / 2, startY + i * lineHeight);
      });

      // Title in top bar
      ctx.font = `600 ${Math.round(WIDTH * 0.022)}px "Segoe UI", sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.textAlign = "center";
      ctx.fillText(title.toUpperCase(), WIDTH / 2, barHeight / 2);
    } else if (style === "neon") {
      const fontSize = Math.round(WIDTH * 0.048);
      ctx.font = `800 ${fontSize}px "Arial Black", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const lines = wrapText(ctx, text.toUpperCase(), maxWidth);
      const lineHeight = fontSize * 1.3;
      const startY = HEIGHT * 0.78 - (lines.length * lineHeight) / 2;

      lines.forEach((line, i) => {
        const y = startY + i * lineHeight;
        // Glow layers
        ctx.shadowColor = "#8b5cf6";
        ctx.shadowBlur = 30;
        ctx.fillStyle = "#c4b5fd";
        ctx.fillText(line, WIDTH / 2, y);
        ctx.shadowBlur = 15;
        ctx.fillText(line, WIDTH / 2, y);
        ctx.shadowBlur = 0;
        // Bright core
        ctx.fillStyle = "#ffffff";
        ctx.fillText(line, WIDTH / 2, y);
      });
      ctx.shadowBlur = 0;
    }

    ctx.globalAlpha = 1;
  };

  const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] => {
    const words = text.split(" ");
    const lines: string[] = [];
    let currentLine = "";
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  };

  const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const renderVideo = useCallback(async (images: SceneImage[], audioBlobUrl: string | null) => {
    const config = platformConfigs[platform];
    const WIDTH = config.width;
    const HEIGHT = config.height;
    const FPS = 30;
    const sceneCount = scenes.length || 1;

    // Calculate scene duration based on text length and audio
    // Aim for 4-6 seconds per scene for natural pacing
    const getSceneDuration = (scene: Scene): number => {
      const wordCount = scene.text.split(" ").length;
      // ~2.5 words per second for comfortable reading
      const readingTime = Math.max(4, Math.min(7, wordCount / 2.5));
      return readingTime;
    };

    const sceneDurations = scenes.map(getSceneDuration);
    const totalDuration = sceneDurations.reduce((sum, d) => sum + d, 0);

    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d")!;

    // Create an offscreen audio element for mixing
    let audioElement: HTMLAudioElement | null = null;
    let audioContext: AudioContext | null = null;
    let audioDestination: MediaStreamAudioDestinationNode | null = null;

    if (audioBlobUrl) {
      audioContext = new AudioContext();
      audioElement = new Audio(audioBlobUrl);
      audioElement.crossOrigin = "anonymous";
      const source = audioContext.createMediaElementSource(audioElement);
      audioDestination = audioContext.createMediaStreamDestination();
      source.connect(audioDestination);
    }

    // Set up MediaRecorder with canvas stream + audio
    const canvasStream = canvas.captureStream(FPS);
    if (audioDestination) {
      audioDestination.stream.getAudioTracks().forEach((track) => {
        canvasStream.addTrack(track);
      });
    }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(canvasStream, {
      mimeType: "video/webm;codecs=vp9",
      videoBitsPerSecond: 8_000_000,
    });
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    // Preload images
    const loadedImages: (HTMLImageElement | null)[] = [];
    for (const img of images) {
      if (img.imageBase64) {
        try {
          loadedImages.push(await loadImage(img.imageBase64));
        } catch {
          loadedImages.push(null);
        }
      } else {
        loadedImages.push(null);
      }
    }

    // Pre-calculate frame ranges for each scene
    const sceneFrameRanges: { start: number; end: number; duration: number }[] = [];
    let frameOffset = 0;
    for (const dur of sceneDurations) {
      const frames = Math.round(dur * FPS);
      sceneFrameRanges.push({ start: frameOffset, end: frameOffset + frames, duration: frames });
      frameOffset += frames;
    }
    const totalFrames = frameOffset;

    return new Promise<string>((resolve, reject) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        resolve(url);
      };
      recorder.onerror = (e) => reject(e);
      recorder.start();

      if (audioElement) {
        audioElement.play().catch(() => {});
      }

      let frame = 0;

      const getSceneAtFrame = (f: number): { index: number; localFrame: number; totalFrames: number } => {
        for (let i = 0; i < sceneFrameRanges.length; i++) {
          const range = sceneFrameRanges[i];
          if (f >= range.start && f < range.end) {
            return { index: i, localFrame: f - range.start, totalFrames: range.duration };
          }
        }
        const last = sceneFrameRanges.length - 1;
        return { index: last, localFrame: sceneFrameRanges[last].duration - 1, totalFrames: sceneFrameRanges[last].duration };
      };

      const drawFrame = () => {
        if (frame >= totalFrames) {
          recorder.stop();
          if (audioElement) audioElement.pause();
          if (audioContext) audioContext.close();
          return;
        }

        const { index: sceneIndex, localFrame: sceneFrame, totalFrames: framesPerScene } = getSceneAtFrame(frame);
        const sceneProgress = sceneFrame / framesPerScene;

        // Background gradient
        const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        gradient.addColorStop(0, "#0f172a");
        gradient.addColorStop(1, "#1e293b");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Draw scene image with slow Ken Burns effect
        const img = loadedImages[sceneIndex];
        if (img) {
          // Slower, more cinematic Ken Burns
          const scale = 1 + sceneProgress * 0.05;
          const offsetX = sceneProgress * 15 * (sceneIndex % 2 === 0 ? 1 : -1);
          const offsetY = sceneProgress * 10 * (sceneIndex % 3 === 0 ? 1 : -1);

          // Cover-fit the image
          const imgAspect = img.width / img.height;
          const canvasAspect = WIDTH / HEIGHT;
          let drawW: number, drawH: number;
          if (imgAspect > canvasAspect) {
            drawH = HEIGHT * scale;
            drawW = drawH * imgAspect;
          } else {
            drawW = WIDTH * scale;
            drawH = drawW / imgAspect;
          }
          const x = (WIDTH - drawW) / 2 + offsetX;
          const y = (HEIGHT - drawH) / 2 + offsetY;

          // Smooth fade in/out (longer crossfade)
          let alpha = 1;
          const fadeFrames = FPS * 0.8;
          if (sceneFrame < fadeFrames) {
            alpha = sceneFrame / fadeFrames;
          } else if (sceneFrame > framesPerScene - fadeFrames) {
            alpha = (framesPerScene - sceneFrame) / fadeFrames;
          }

          ctx.globalAlpha = alpha;
          ctx.drawImage(img, x, y, drawW, drawH);
          ctx.globalAlpha = 1;
        } else {
          // Placeholder gradient per scene
          const hue = (sceneIndex * 50 + 200) % 360;
          const grad = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 100, WIDTH / 2, HEIGHT / 2, 800);
          grad.addColorStop(0, `hsl(${hue}, 60%, 30%)`);
          grad.addColorStop(1, `hsl(${hue + 30}, 40%, 15%)`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, WIDTH, HEIGHT);
        }

        // Subtle vignette overlay
        const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, WIDTH * 0.3, WIDTH / 2, HEIGHT / 2, WIDTH * 0.9);
        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(0,0,0,0.5)");
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        // Draw caption
        const scene = scenes[sceneIndex];
        if (scene) {
          drawCaption(ctx, scene.text, scene.title, WIDTH, HEIGHT, sceneFrame, framesPerScene, FPS, captionStyle);
        }

        // Progress update
        setVideoProgress(Math.round((frame / totalFrames) * 100));
        frame++;
        requestAnimationFrame(drawFrame);
      };

      drawFrame();
    });
  }, [scenes, platform, captionStyle]);

  const generateFullVideo = async () => {
    if (scenes.length === 0) {
      toast.error("Please generate scenes first");
      return;
    }

    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }

    try {
      // Step 1: Generate images
      setVideoStep("generating-images");
      setVideoProgress(0);

      let images: SceneImage[];
      try {
        images = await generateSceneImages();
        setSceneImages(images);
      } catch (err) {
        console.error("Image generation failed, using placeholders:", err);
        images = scenes.map((_, i) => ({ sceneIndex: i, imageBase64: "" }));
        setSceneImages(images);
        toast.info("Using placeholder visuals (image generation had issues)");
      }

      // Step 2: Sync voice
      setVideoStep("syncing-voice");
      setVideoProgress(50);

      // Step 3: Render video
      setVideoStep("rendering");
      setVideoProgress(60);

      const resultUrl = await renderVideo(images, audioUrl);

      setVideoUrl(resultUrl);
      setVideoStep("done");
      setVideoProgress(100);
      toast.success("Video generated successfully!");
    } catch (err: any) {
      console.error("Video generation error:", err);
      toast.error(err?.message || "Failed to generate video");
      setVideoStep("idle");
      setVideoProgress(0);
    }
  };

  const handleVideoDownload = () => {
    if (!videoUrl) return;
    const config = platformConfigs[platform];
    const a = document.createElement("a");
    a.href = videoUrl;
    a.download = `${platform}-video-${Date.now()}.webm`;
    a.click();
  };

  const canGenerateVideo = script && scenes.length > 0 && !scenesLoading && !loading;
  const currentPlatform = platformConfigs[platform];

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

            {voiceError && !voiceLoading && !audioUrl && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                <p className="font-medium">Voiceover is unavailable</p>
                <p className="mt-1 text-destructive/80">{voiceError}</p>
                <p className="mt-2 text-xs text-destructive/70">
                  Reconnect ElevenLabs in Connectors, then try generating the voiceover again.
                </p>
              </div>
            )}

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

      {/* ── Generate Full Video Section ── */}
      {canGenerateVideo && (
        <div className="space-y-4 animate-fade-in">
          <div className="flex items-center gap-2">
            <Clapperboard className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold text-foreground">Generate Full Video</h2>
          </div>

          <div className="rounded-xl border bg-card p-6 shadow-card space-y-5">
            <p className="text-sm text-muted-foreground">
              Combine your script, scenes{audioUrl ? ", and voiceover" : ""} into a professional video.
              {!audioUrl && (
                <span className="block mt-1 text-xs text-muted-foreground/80">
                  💡 Generate a voiceover first for a video with audio.
                </span>
              )}
            </p>

            {/* Platform & Caption Settings */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Video className="h-3.5 w-3.5" /> Platform / Format
                </Label>
                <Select value={platform} onValueChange={(v) => setPlatform(v as VideoPlatform)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(platformConfigs).map(([key, val]) => (
                      <SelectItem key={key} value={key}>
                        {val.label} — {val.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Output: {currentPlatform.width}×{currentPlatform.height}px
                </p>
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Type className="h-3.5 w-3.5" /> Caption Style
                </Label>
                <Select value={captionStyle} onValueChange={(v) => setCaptionStyle(v as CaptionStyle)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(captionStyles).map(([key, val]) => (
                      <SelectItem key={key} value={key}>
                        {val.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {captionStyles[captionStyle].description}
                </p>
              </div>
            </div>

            {/* Caption Style Preview */}
            <div className="rounded-lg border bg-secondary/20 p-4">
              <p className="text-xs font-medium text-muted-foreground mb-2">CAPTION PREVIEW</p>
              <div
                className="relative rounded-lg overflow-hidden flex items-end justify-center"
                style={{
                  background: "linear-gradient(135deg, #1a1a2e, #16213e)",
                  aspectRatio: `${currentPlatform.width}/${currentPlatform.height}`,
                  maxHeight: 200,
                }}
              >
                {captionStyle === "none" && (
                  <p className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground/50">No captions</p>
                )}
                {captionStyle === "minimal" && (
                  <div className="mb-4 px-3 py-1.5 rounded-lg bg-black/45">
                    <p className="text-[10px] text-white/90 font-medium">Sample caption text here</p>
                  </div>
                )}
                {captionStyle === "bold" && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <p className="text-sm font-black text-white uppercase" style={{ textShadow: "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000" }}>
                      SAMPLE TEXT
                    </p>
                  </div>
                )}
                {captionStyle === "karaoke" && (
                  <div className="mb-4 px-3 py-1.5 rounded-lg bg-black/70">
                    <p className="text-[10px] font-bold">
                      <span className="text-yellow-400">SAMPLE </span>
                      <span className="text-white/50">TEXT HERE</span>
                    </p>
                  </div>
                )}
                {captionStyle === "cinematic" && (
                  <>
                    <div className="absolute top-0 left-0 right-0 h-5 bg-black/85 flex items-center justify-center">
                      <p className="text-[7px] text-white/50 tracking-widest">SCENE 1</p>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-5 bg-black/85 flex items-center justify-center">
                      <p className="text-[8px] text-white/80 italic font-serif">Sample caption text</p>
                    </div>
                  </>
                )}
                {captionStyle === "neon" && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <p className="text-[11px] font-bold text-white" style={{ textShadow: "0 0 10px #8b5cf6, 0 0 20px #8b5cf6, 0 0 30px #8b5cf6" }}>
                      SAMPLE TEXT
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Button
              onClick={generateFullVideo}
              disabled={videoStep !== "idle" && videoStep !== "done"}
              variant="hero"
              className="w-full h-12 text-base"
            >
              {videoStep !== "idle" && videoStep !== "done" ? (
                <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> {stepLabels[videoStep]}</>
              ) : (
                <><Video className="mr-2 h-5 w-5" /> 🎬 Generate {currentPlatform.label} Video</>
              )}
            </Button>

            {/* Progress Section */}
            {videoStep !== "idle" && videoStep !== "done" && (
              <div className="space-y-3 animate-fade-in">
                <Progress value={videoProgress} className="h-3" />
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{stepLabels[videoStep]}</span>
                  <span className="font-mono text-primary font-semibold">{videoProgress}%</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  {(["generating-images", "syncing-voice", "rendering"] as VideoStep[]).map((step, i) => {
                    const isActive = videoStep === step;
                    const isDone =
                      (step === "generating-images" && ["syncing-voice", "rendering", "done"].includes(videoStep)) ||
                      (step === "syncing-voice" && ["rendering", "done"].includes(videoStep)) ||
                      (step === "rendering" && (videoStep as string) === "done");
                    return (
                      <div
                        key={step}
                        className={`rounded-lg border p-2 transition-all duration-300 ${
                          isActive
                            ? "border-primary bg-primary/10 text-primary"
                            : isDone
                            ? "border-green-500/30 bg-green-500/10 text-green-600"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        <div className="font-medium">{["Visuals", "Voice Sync", "Render"][i]}</div>
                        <div className="mt-0.5">
                          {isDone ? "✓" : isActive ? <Loader2 className="inline h-3 w-3 animate-spin" /> : "—"}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Video Preview */}
            {videoUrl && videoStep === "done" && (
              <div className="space-y-4 animate-fade-in">
                <div
                  className="relative mx-auto overflow-hidden rounded-xl border bg-muted"
                  style={{
                    maxWidth: currentPlatform.width > currentPlatform.height ? 500 : 360,
                    aspectRatio: `${currentPlatform.width}/${currentPlatform.height}`,
                  }}
                >
                  <video
                    ref={videoRef}
                    src={videoUrl}
                    controls
                    className="h-full w-full object-contain"
                    playsInline
                  />
                </div>

                <div className="flex gap-3">
                  <Button variant="hero" className="flex-1 h-11" onClick={handleVideoDownload}>
                    <Download className="mr-2 h-4 w-4" /> Download {currentPlatform.label} Video
                  </Button>
                  <Button variant="secondary" className="h-11" onClick={generateFullVideo}>
                    <RefreshCw className="mr-2 h-4 w-4" /> Regenerate
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hidden canvas for rendering */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
