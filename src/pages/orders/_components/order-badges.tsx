import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { OrderRoute, OrderStatus } from "@/lib/firestore-types";

interface StatusConfig {
  label: string;
  className: string;
}

interface RouteConfig {
  label: string;
  steps: string;
  className: string;
}

export const STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  pending: {
    label: "Pending",
    className: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700",
  },
  scheduled: {
    label: "Scheduled",
    className: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  },
  in_progress: {
    label: "In Progress",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  delayed: {
    label: "Delayed",
    className: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300 border-red-200 dark:border-red-800",
  },
};

export const ROUTE_CONFIG: Record<OrderRoute, RouteConfig> = {
  PSS: {
    label: "PSS",
    steps: "Screen Prep → Print → Steam → Wash → Finish",
    className: "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300 border-purple-200 dark:border-purple-800",
  },
  PD: {
    label: "PD",
    steps: "Screen Prep → Print → Wash → Dry → Finish",
    className: "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  },
  Reactive: {
    label: "Reactive",
    steps: "Pre-treat → Print → Steam → Wash → Dry → QC",
    className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  Acid: {
    label: "Acid",
    steps: "Pre-treat → Print → Steam → Wash → Dry → QC",
    className: "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-300 border-orange-200 dark:border-orange-800",
  },
  Disperse: {
    label: "Disperse",
    steps: "Pre-treat → Print → Heat Set → Wash → Dry → QC",
    className: "bg-pink-50 text-pink-700 dark:bg-pink-950 dark:text-pink-300 border-pink-200 dark:border-pink-800",
  },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-medium", config.className)}
    >
      {config.label}
    </Badge>
  );
}

export function RouteBadge({ route }: { route: OrderRoute }) {
  const config = ROUTE_CONFIG[route];
  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-medium", config.className)}
      title={config.steps}
    >
      {config.label}
    </Badge>
  );
}
