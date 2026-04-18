import { cn } from "@/lib/utils";
import type { ScheduleStatus } from "@/lib/firestore-types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface GanttBarProps {
  block: {
    orderId: string;
    stepName: string;
    machine: string;
    startTime: number;
    endTime: number;
    status: ScheduleStatus;
    batchGroup?: string;
  };
  timeScale: number;
}

const STATUS_COLORS: Record<ScheduleStatus, string> = {
  scheduled: "bg-blue-500/80 dark:bg-blue-600/80 border-blue-600 dark:border-blue-500",
  running: "bg-amber-500/80 dark:bg-amber-600/80 border-amber-600 dark:border-amber-500",
  completed: "bg-emerald-500/80 dark:bg-emerald-600/80 border-emerald-600 dark:border-emerald-500",
  delayed: "bg-red-500/80 dark:bg-red-600/80 border-red-600 dark:border-red-500",
};

function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}h ${m}m`;
}

export function GanttBar({ block, timeScale }: GanttBarProps) {
  const left = block.startTime * timeScale;
  const width = Math.max(8, (block.endTime - block.startTime) * timeScale);
  const isDelayed = block.status === "delayed";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={cn(
            "absolute top-1 h-8 rounded-md border flex items-center px-1.5 cursor-pointer",
            "text-white text-[10px] font-medium overflow-hidden whitespace-nowrap",
            "transition-all duration-200 hover:brightness-110 hover:shadow-md hover:z-20",
            STATUS_COLORS[block.status],
            isDelayed && "gantt-bar-delayed"
          )}
          style={{
            left: `${left}px`,
            width: `${width}px`,
          }}
        >
          <span className="truncate">
            {block.orderId} · {block.stepName}
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent
        side="top"
        className="max-w-xs z-50"
      >
        <div className="space-y-1 text-xs">
          <p className="font-semibold text-sm">{block.orderId}</p>
          <p>
            <span className="text-muted-foreground">Step:</span> {block.stepName}
          </p>
          <p>
            <span className="text-muted-foreground">Machine:</span>{" "}
            {block.machine}
          </p>
          <p>
            <span className="text-muted-foreground">Time:</span>{" "}
            {formatTime(block.startTime)} → {formatTime(block.endTime)}
          </p>
          <p>
            <span className="text-muted-foreground">Duration:</span>{" "}
            {formatTime(block.endTime - block.startTime)}
          </p>
          <p>
            <span className="text-muted-foreground">Status:</span>{" "}
            <span className="capitalize">{block.status}</span>
          </p>
          {block.batchGroup && (
            <p>
              <span className="text-muted-foreground">Batch:</span>{" "}
              {block.batchGroup}
            </p>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
