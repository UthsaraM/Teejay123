import { useState, useMemo, useCallback } from "react";
import { toast } from "sonner";
import {
  ZoomIn,
  ZoomOut,
  Play,
  AlertTriangle,
  Layers,
  Activity,
  Clock,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useSchedules } from "@/hooks/use-schedules";
import { clearAndInsertSchedule } from "@/hooks/use-schedules";
import { fetchOrdersByStatus } from "@/hooks/use-orders";
import {
  scheduleOrders,
  detectBottlenecks,
  calcMachineUtilization,
} from "@/lib/scheduling-engine";
import { GanttChart } from "./_components/gantt-chart";
import type { ScheduleDoc } from "@/lib/firestore-types";

export default function SchedulePage() {
  const { schedules, loading } = useSchedules();
  const [timeScale, setTimeScale] = useState(3);
  const [isScheduling, setIsScheduling] = useState(false);

  const bottlenecks = useMemo(
    () => detectBottlenecks(schedules),
    [schedules]
  );

  const utilization = useMemo(
    () => calcMachineUtilization(schedules),
    [schedules]
  );

  const avgUtilization = useMemo(() => {
    const values = Object.values(utilization);
    if (values.length === 0) return 0;
    return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  }, [utilization]);

  const kpis = useMemo(() => {
    const totalSteps = schedules.length;
    const activeJobs = schedules.filter((s) => s.status === "running").length;
    const delayedJobs = schedules.filter((s) => s.status === "delayed").length;
    return { totalSteps, activeJobs, delayedJobs };
  }, [schedules]);

  const batchGroups = useMemo(() => {
    const groups = new Set<string>();
    schedules.forEach((s) => {
      if (s.batchGroup) groups.add(s.batchGroup);
    });
    return Array.from(groups);
  }, [schedules]);

  const handleRunSchedule = useCallback(async () => {
    setIsScheduling(true);
    try {
      const orders = await fetchOrdersByStatus("pending", "scheduled");

      if (orders.length === 0) {
        toast.info("No pending or scheduled orders to schedule");
        return;
      }

      const blocks = scheduleOrders(
        orders.map((o) => ({
          orderId: o.orderId,
          fabricLength: o.fabricLength,
          route: o.route,
          dueDate: o.dueDate,
          priority: o.priority,
        }))
      );

      const scheduleDocsToInsert: ScheduleDoc[] = blocks.map((b) => ({
        orderId: b.orderId,
        stepName: b.stepName,
        machine: b.machine,
        startTime: b.startTime,
        endTime: b.endTime,
        status: b.status,
        batchGroup: b.batchGroup,
      }));

      const orderIds = [...new Set(blocks.map((b) => b.orderId))];

      await clearAndInsertSchedule(scheduleDocsToInsert, orderIds);

      toast.success(
        `Scheduled ${orderIds.length} orders across ${blocks.length} steps`
      );
    } catch (err) {
      console.error("Scheduling failed:", err);
      toast.error("Scheduling failed. Please try again.");
    } finally {
      setIsScheduling(false);
    }
  }, []);

  const handleZoomIn = () =>
    setTimeScale((prev) => Math.min(12, prev + 1));
  const handleZoomOut = () =>
    setTimeScale((prev) => Math.max(1, prev - 1));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Production Schedule
          </h1>
          <p className="text-muted-foreground mt-1">
            Auto-schedule orders and visualize the production timeline
          </p>
        </div>
        <Button
          onClick={handleRunSchedule}
          disabled={isScheduling}
          className="gap-2"
          size="lg"
        >
          <Play className="w-4 h-4" />
          {isScheduling ? "Scheduling..." : "Run Schedule"}
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Layers className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {loading ? <Skeleton className="h-7 w-10" /> : kpis.totalSteps}
                </p>
                <p className="text-xs text-muted-foreground">Total Steps</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {loading ? <Skeleton className="h-7 w-10" /> : kpis.activeJobs}
                </p>
                <p className="text-xs text-muted-foreground">Active Jobs</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {loading ? <Skeleton className="h-7 w-10" /> : kpis.delayedJobs}
                </p>
                <p className="text-xs text-muted-foreground">Delayed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {loading ? (
                    <Skeleton className="h-7 w-10" />
                  ) : (
                    `${avgUtilization}%`
                  )}
                </p>
                <p className="text-xs text-muted-foreground">Avg Utilization</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottleneck Alerts */}
      {bottlenecks.length > 0 && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-800 dark:text-red-300 text-sm">
              Bottleneck Detected
            </p>
            <p className="text-red-600 dark:text-red-400 text-xs mt-1">
              {bottlenecks.join(", ")} — utilization over 80%
            </p>
          </div>
        </div>
      )}

      {/* Batch Groups */}
      {batchGroups.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">Batches:</span>
          {batchGroups.map((g) => (
            <Badge key={g} variant="secondary" className="text-xs">
              {g}
            </Badge>
          ))}
        </div>
      )}

      {/* Legend + Zoom Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium">
            Color Legend:
          </span>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-blue-500" />
            <span className="text-xs text-muted-foreground">Scheduled</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-amber-500" />
            <span className="text-xs text-muted-foreground">Running</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-emerald-500" />
            <span className="text-xs text-muted-foreground">Completed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-red-500" />
            <span className="text-xs text-muted-foreground">Delayed</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleZoomOut}
            disabled={timeScale <= 1}
            className="h-8 w-8"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-xs text-muted-foreground font-mono w-10 text-center">
            {timeScale}x
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={handleZoomIn}
            disabled={timeScale >= 12}
            className="h-8 w-8"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Gantt Chart */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <GanttChart
          blocks={schedules}
          timeScale={timeScale}
          bottlenecks={bottlenecks}
          utilization={utilization}
        />
      )}
    </div>
  );
}
