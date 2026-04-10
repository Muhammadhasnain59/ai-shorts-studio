import { Video, Zap, Download, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";

const stats = [
  { label: "Videos Generated", value: "24", icon: Video, color: "text-primary" },
  { label: "Remaining Credits", value: "76", icon: Zap, color: "text-primary" },
  { label: "Total Exports", value: "18", icon: Download, color: "text-primary" },
];

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Welcome back, {user?.name || "User"}</h1>
          <p className="text-muted-foreground">Here's what's happening with your videos.</p>
        </div>
        <Link to="/dashboard/create">
          <Button variant="hero">
            <Plus className="mr-2 h-4 w-4" />
            Create New Video
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s, i) => (
          <div key={i} className="rounded-xl border bg-card p-6 shadow-card transition-all hover:shadow-card-hover">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">{s.label}</p>
              <s.icon className={`h-5 w-5 ${s.color}`} />
            </div>
            <p className="mt-3 text-3xl font-bold text-card-foreground">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
