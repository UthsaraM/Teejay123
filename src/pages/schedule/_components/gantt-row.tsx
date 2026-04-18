import { cn } from "@/lib/utils";
import { GanttBar } from "./gantt-bar";
import type { ScheduleWithId } from "@/lib/firestore-types";

interface GanttRowProps {
  machineName: string;
  blocks: ScheduleWithId[];
  timeScale: number;
  isBottleneck: boolean;
  utilization: number;
}

export function GanttRow({
  machineName,
  blocks,
  timeScale,
  isBottleneck,
  utilization,
}: GanttRowProps) {
  return (
    <div
      className={cn(
        "flex border-b border-border min-h-[42px]",
        isBottleneck && "bg-red-50/50 dark:bg-red-950/20"
      )}
    >
      {/* Machine Label */}
      <div className="w-48 shrink-0 flex items-center gap-2 px-3 py-1 border-r border-border bg-muted/30 sticky left-0 z-10">
        <div
          className={cn(
            "w-2.5 h-2.5 rounded-full shrink-0",
            isBottleneck
              ? "bg-red-500 animate-pulse"
              : "bg-emerald-500"
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium truncate">{machineName}</p>
          <p
            className={cn(
              "text-[10px] tabular-nums",
              utilization >= 80
                ? "text-red-500"
                : utilization >= 50
                  ? "text-amber-500"
                  : "text-muted-foreground"
            )}
          >
            {utilization}%
          </p>
        </div>
      </div>

      {/* Timeline Area */}
      <div className="flex-1 relative overflow-visible">
        {blocks.map((block) => (
          <GanttBar
            key={block.id}
            block={block}
            timeScale={timeScale}
          />
        ))}
      </div>
    </div>
  );
}
