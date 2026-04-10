import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Zap, Video, Wand2, Download, Check } from "lucide-react";

const features = [
  { icon: Wand2, title: "AI Script Generation", desc: "Generate engaging scripts from a single topic or idea in seconds." },
  { icon: Video, title: "Auto Visuals", desc: "AI selects and composes stunning visuals that match your content." },
  { icon: Zap, title: "Instant Voiceover", desc: "Natural-sounding AI voices bring your scripts to life automatically." },
  { icon: Download, title: "One-Click Export", desc: "Export your shorts in HD, ready for TikTok, Reels, and YouTube." },
];

const pricing = [
  { name: "Free", price: "$0", period: "/mo", features: ["5 videos/month", "720p export", "Basic voices", "Watermark"], cta: "Get Started", popular: false },
  { name: "Pro", price: "$19", period: "/mo", features: ["50 videos/month", "1080p export", "Premium voices", "No watermark", "Priority support"], cta: "Start Free Trial", popular: true },
  { name: "Unlimited", price: "$49", period: "/mo", features: ["Unlimited videos", "4K export", "All voices", "No watermark", "API access", "Custom branding"], cta: "Contact Sales", popular: false },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 glass border-b">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="text-xl font-bold text-gradient">AI Shorts</Link>
          <div className="flex items-center gap-3">
            <Link to="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
            <Link to="/signup"><Button size="sm">Get Started</Button></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="container py-24 md:py-32 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl animate-fade-in">
          Create Viral Shorts in Seconds with <span className="text-gradient">AI</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground animate-fade-in" style={{ animationDelay: "0.1s" }}>
          Generate scripts, visuals, and voiceovers automatically. From idea to publish-ready short in under a minute.
        </p>
        <div className="mt-10 flex justify-center gap-4 animate-fade-in" style={{ animationDelay: "0.2s" }}>
          <Link to="/signup"><Button variant="hero" size="lg">Get Started</Button></Link>
          <Button variant="hero-outline" size="lg">Watch Demo</Button>
        </div>
      </section>

      {/* Features */}
      <section className="container py-20">
        <h2 className="text-center text-3xl font-bold">Everything you need to go viral</h2>
        <p className="mx-auto mt-3 max-w-md text-center text-muted-foreground">Powerful AI tools that handle the heavy lifting so you can focus on creativity.</p>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <div key={i} className="group rounded-xl border bg-card p-6 shadow-card transition-all duration-300 hover:shadow-card-hover hover:-translate-y-1">
              <div className="mb-4 inline-flex rounded-lg bg-primary/10 p-3">
                <f.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-card-foreground">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="container py-20">
        <h2 className="text-center text-3xl font-bold">Simple, transparent pricing</h2>
        <p className="mx-auto mt-3 max-w-md text-center text-muted-foreground">Start free. Upgrade when you're ready.</p>
        <div className="mt-14 grid gap-8 md:grid-cols-3">
          {pricing.map((p, i) => (
            <div key={i} className={`relative rounded-xl border p-8 shadow-card transition-all hover:shadow-card-hover ${p.popular ? "border-primary ring-2 ring-primary/20" : "bg-card"}`}>
              {p.popular && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-hero-gradient px-4 py-1 text-xs font-medium text-primary-foreground">Most Popular</span>}
              <h3 className="text-lg font-semibold text-card-foreground">{p.name}</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-bold text-card-foreground">{p.price}</span>
                <span className="text-muted-foreground">{p.period}</span>
              </div>
              <ul className="mt-6 space-y-3">
                {p.features.map((feat, j) => (
                  <li key={j} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-primary" />
                    {feat}
                  </li>
                ))}
              </ul>
              <Link to="/signup">
                <Button className="mt-8 w-full" variant={p.popular ? "hero" : "outline"}>{p.cta}</Button>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t">
        <div className="container flex flex-col items-center gap-4 py-10 md:flex-row md:justify-between">
          <span className="text-sm font-semibold text-gradient">AI Shorts</span>
          <p className="text-sm text-muted-foreground">© 2026 AI Shorts. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
