import { useMemo } from "react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  Clock,
  Play,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useSchedules, updateBlockStatus } from "@/hooks/use-schedules";
import { ALL_MACHINES } from "@/lib/scheduling-engine";
import type { ScheduleStatus, ScheduleWithId } from "@/lib/firestore-types";

function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

const STATUS_BUTTON_CONFIG: {
  status: ScheduleStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    status: "scheduled",
    label: "Scheduled",
    activeClass: "bg-blue-500 text-white hover:bg-blue-600",
  },
  {
    status: "running",
    label: "Running",
    activeClass: "bg-amber-500 text-white hover:bg-amber-600",
  },
  {
    status: "completed",
    label: "Completed",
    activeClass: "bg-emerald-500 text-white hover:bg-emerald-600",
  },
  {
    status: "delayed",
    label: "Delayed",
    activeClass: "bg-red-500 text-white hover:bg-red-600",
  },
];

interface MachineCardProps {
  machineName: string;
  blocks: ScheduleWithId[];
}

function MachineCard({ machineName, blocks }: MachineCardProps) {
  const hasRunning = blocks.some((b) => b.status === "running");
  const hasDelayed = blocks.some((b) => b.status === "delayed");
  const nextScheduled = blocks.find((b) => b.status === "scheduled");

  const handleStatusChange = async (
    block: ScheduleWithId,
    newStatus: ScheduleStatus
  ) => {
    try {
      await updateBlockStatus(block.id, newStatus, block.orderId);
      toast.success(
        `${block.orderId} · ${block.stepName} → ${newStatus}`
      );
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleStartNext = async () => {
    if (!nextScheduled) return;
    try {
      await updateBlockStatus(
        nextScheduled.id,
        "running",
        nextScheduled.orderId
      );
      toast.success(
        `Started ${nextScheduled.orderId} · ${nextScheduled.stepName}`
      );
    } catch {
      toast.error("Failed to start job");
    }
  };

  // Sort blocks by startTime
  const sortedBlocks = [...blocks].sort((a, b) => a.startTime - b.startTime);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            {hasRunning ? (
              <Activity className="w-4 h-4 text-amber-500 animate-pulse" />
            ) : hasDelayed ? (
              <AlertTriangle className="w-4 h-4 text-red-500" />
            ) : (
              <Clock className="w-4 h-4 text-muted-foreground" />
            )}
            {machineName}
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            {blocks.length} jobs
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        {sortedBlocks.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            No jobs assigned
          </p>
        ) : (
          sortedBlocks.map((block) => (
            <div
              key={block.id}
              className="rounded-lg border border-border p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium font-mono">
                    {block.orderId}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {block.stepName}
                  </p>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {formatTime(block.startTime)} – {formatTime(block.endTime)}
                </span>
              </div>
              <div className="flex gap-1 flex-wrap">
                {STATUS_BUTTON_CONFIG.map((cfg) => (
                  <button
                    key={cfg.status}
                    onClick={() => handleStatusChange(block, cfg.status)}
                    className={cn(
                      "px-2 py-1 rounded text-[10px] font-medium transition-all duration-200",
                      block.status === cfg.status
                        ? cfg.activeClass
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    )}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}

        {/* Start Next Job */}
        {nextScheduled && (
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-2 mt-2"
            onClick={handleStartNext}
          >
            <Play className="w-3 h-3" />
            Start Next Job
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function TrackingPage() {
  const { schedules, loading } = useSchedules();

  const blocksByMachine = useMemo(() => {
    const map = new Map<string, ScheduleWithId[]>();
    ALL_MACHINES.forEach((m) => map.set(m, []));
    schedules.forEach((s) => {
      const list = map.get(s.machine);
      if (list) list.push(s);
    });
    return map;
  }, [schedules]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Job Tracking</h1>
          <p className="text-muted-foreground mt-1">
            Monitor and update job statuses in real time
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  const hasAnyBlocks = schedules.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Job Tracking</h1>
        <p className="text-muted-foreground mt-1">
          Monitor and update job statuses in real time
        </p>
      </div>

      {!hasAnyBlocks ? (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium">No jobs scheduled yet</p>
            <p className="text-muted-foreground mt-1 mb-4">
              Run the scheduler to assign jobs to machines
            </p>
            <Link to="/schedule">
              <Button variant="outline" className="gap-2">
                <Calendar className="w-4 h-4" />
                Go to Schedule
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ALL_MACHINES.map((machine) => (
            <MachineCard
              key={machine}
              machineName={machine}
              blocks={blocksByMachine.get(machine) || []}
            />
          ))}
        </div>
      )}
    </div>
  );
}
