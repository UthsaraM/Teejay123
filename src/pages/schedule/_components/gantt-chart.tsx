import { useMemo } from "react";
import { GanttRow } from "./gantt-row";
import { ALL_MACHINES } from "@/lib/scheduling-engine";
import type { ScheduleWithId } from "@/lib/firestore-types";

interface GanttChartProps {
  blocks: ScheduleWithId[];
  timeScale: number;
  bottlenecks: string[];
  utilization: Record<string, number>;
}

export function GanttChart({
  blocks,
  timeScale,
  bottlenecks,
  utilization,
}: GanttChartProps) {
  const maxTime = useMemo(() => {
    if (blocks.length === 0) return 480; // default 8 hours
    return Math.max(...blocks.map((b) => b.endTime)) + 30;
  }, [blocks]);

  const hourTicks = useMemo(() => {
    const ticks: number[] = [];
    for (let h = 0; h <= Math.ceil(maxTime / 60); h++) {
      ticks.push(h);
    }
    return ticks;
  }, [maxTime]);

  const blocksByMachine = useMemo(() => {
    const map = new Map<string, ScheduleWithId[]>();
    ALL_MACHINES.forEach((m) => map.set(m, []));
    blocks.forEach((b) => {
      const list = map.get(b.machine);
      if (list) list.push(b);
    });
    return map;
  }, [blocks]);

  const totalWidth = maxTime * timeScale;

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <div style={{ minWidth: `${totalWidth + 192}px` }}>
          {/* Header Row */}
          <div className="flex border-b border-border bg-muted/50 sticky top-0 z-20">
            <div className="w-48 shrink-0 flex items-center px-3 py-2 border-r border-border font-medium text-xs text-muted-foreground">
              Machine
            </div>
            <div className="flex-1 relative h-8">
              {hourTicks.map((h) => (
                <div
                  key={h}
                  className="absolute top-0 h-full flex items-center"
                  style={{ left: `${h * 60 * timeScale}px` }}
                >
                  <span className="text-[10px] text-muted-foreground font-mono px-1">
                    {h}h
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Machine Rows */}
          {ALL_MACHINES.map((machine) => (
            <GanttRow
              key={machine}
              machineName={machine}
              blocks={blocksByMachine.get(machine) || []}
              timeScale={timeScale}
              isBottleneck={bottlenecks.includes(machine)}
              utilization={utilization[machine] || 0}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
