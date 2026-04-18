import { useMemo } from "react";
import { format } from "date-fns";
import {
  Activity,
  CalendarClock,
  Gauge,
  AlertTriangle,
  Printer,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useOrders, useOrderStats } from "@/hooks/use-orders";
import { useSchedules } from "@/hooks/use-schedules";
import {
  StatusBadge,
  RouteBadge,
} from "@/pages/orders/_components/order-badges";
import {
  ALL_MACHINES,
  calcMachineUtilization,
  detectBottlenecks,
} from "@/lib/scheduling-engine";
import type { OrderRoute, OrderStatus } from "@/lib/firestore-types";

export default function DashboardPage() {
  const { orders, loading: ordersLoading } = useOrders();
  const { stats, loading: statsLoading } = useOrderStats();
  const { schedules, loading: schedulesLoading } = useSchedules();

  const loading = ordersLoading || statsLoading || schedulesLoading;

  // KPI computations
  const activeJobs = useMemo(
    () => schedules.filter((s) => s.status === "running").length,
    [schedules]
  );

  const ordersDueToday = useMemo(() => {
    const today = format(new Date(), "yyyy-MM-dd");
    return orders.filter((o) => o.dueDate === today).length;
  }, [orders]);

  const machineUtilization = useMemo(() => {
    const machinesWithRunning = new Set(
      schedules.filter((s) => s.status === "running").map((s) => s.machine)
    );
    return Math.round((machinesWithRunning.size / ALL_MACHINES.length) * 100);
  }, [schedules]);

  const utilization = useMemo(
    () => calcMachineUtilization(schedules),
    [schedules]
  );

  const bottlenecks = useMemo(
    () => detectBottlenecks(schedules),
    [schedules]
  );

  const recentOrders = useMemo(() => {
    return orders.slice(0, 5);
  }, [orders]);

  const kpiCards = [
    {
      label: "Active Jobs",
      value: activeJobs,
      icon: Activity,
      iconColor: "text-amber-500",
      bgColor: "bg-amber-500/10",
    },
    {
      label: "Orders Due Today",
      value: ordersDueToday,
      icon: CalendarClock,
      iconColor: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      label: "Machine Utilization",
      value: `${machineUtilization}%`,
      icon: Gauge,
      iconColor: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
    },
    {
      label: "Delayed Orders",
      value: stats.delayed,
      icon: AlertTriangle,
      iconColor: "text-red-500",
      bgColor: "bg-red-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Real-time overview of your textile print floor
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    kpi.bgColor
                  )}
                >
                  <kpi.icon className={cn("w-5 h-5", kpi.iconColor)} />
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums">
                    {loading ? <Skeleton className="h-7 w-10 inline-block" /> : kpi.value}
                  </p>
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bottleneck Alert */}
      {bottlenecks.length > 0 && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-800 dark:text-red-300 text-sm">
              Bottleneck Alert
            </p>
            <p className="text-red-600 dark:text-red-400 text-xs mt-1">
              {bottlenecks.join(", ")} — machine utilization exceeds 80%
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Machine Fleet */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Printer className="w-5 h-5" />
              Machine Fleet
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))
            ) : (
              ALL_MACHINES.map((machine) => {
                const util = utilization[machine] || 0;
                const isBneck = bottlenecks.includes(machine);
                return (
                  <div key={machine} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className={cn(
                            "w-2 h-2 rounded-full",
                            isBneck
                              ? "bg-red-500 animate-pulse"
                              : "bg-emerald-500"
                          )}
                        />
                        <span className="text-sm">{machine}</span>
                        {isBneck && (
                          <Badge
                            variant="destructive"
                            className="text-[10px] px-1.5 py-0"
                          >
                            Bottleneck
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {util}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          util >= 80
                            ? "bg-red-500"
                            : util >= 50
                              ? "bg-amber-500"
                              : "bg-emerald-500"
                        )}
                        style={{ width: `${Math.min(100, util)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Orders */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : recentOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No orders yet
              </p>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="min-w-0">
                        <p className="text-sm font-medium font-mono truncate">
                          {order.orderId}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {order.customerName} · {order.fabricType}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <RouteBadge route={order.route as OrderRoute} />
                      <StatusBadge status={order.status as OrderStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
