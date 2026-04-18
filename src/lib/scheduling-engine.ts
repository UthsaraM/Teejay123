// Pure TypeScript scheduling engine — zero Firebase imports

import type { OrderRoute, ScheduleStatus } from "@/lib/firestore-types";

// ─── Types ────────────────────────────────────────────────────────
export interface OrderInput {
  orderId: string;
  fabricLength: number;
  route: OrderRoute;
  dueDate: string;
  priority?: number;
}

export interface ScheduledBlock {
  orderId: string;
  stepName: string;
  machine: string;
  startTime: number;
  endTime: number;
  status: ScheduleStatus;
  batchGroup?: string;
}

// ─── Constants ────────────────────────────────────────────────────
export const MACHINE_SPEEDS: Record<string, number> = {
  "Print Machine 1": 15,
  "Print Machine 2": 15,
  "Print Machine 3": 12,
  "Steaming Machine": 8,
  "Washing Machine 1": 20,
  "Washing Machine 2": 20,
  "Drying Machine": 25,
  "Finishing Machine": 18,
  "Quality Control": 10,
  "Screen Prep": 5,
};

export const ALL_MACHINES = Object.keys(MACHINE_SPEEDS);

type MachineGroup = "print" | "steam" | "wash" | "dry" | "finish" | "qc" | "prep";

export const MACHINE_GROUPS: Record<MachineGroup, string[]> = {
  print: ["Print Machine 1", "Print Machine 2", "Print Machine 3"],
  steam: ["Steaming Machine"],
  wash: ["Washing Machine 1", "Washing Machine 2"],
  dry: ["Drying Machine"],
  finish: ["Finishing Machine"],
  qc: ["Quality Control"],
  prep: ["Screen Prep"],
};

interface RouteStep {
  stepName: string;
  machineGroup: MachineGroup;
}

export const ROUTE_STEPS: Record<OrderRoute, RouteStep[]> = {
  PSS: [
    { stepName: "Screen Prep", machineGroup: "prep" },
    { stepName: "Print", machineGroup: "print" },
    { stepName: "Steam", machineGroup: "steam" },
    { stepName: "Wash", machineGroup: "wash" },
    { stepName: "Finish", machineGroup: "finish" },
  ],
  PD: [
    { stepName: "Screen Prep", machineGroup: "prep" },
    { stepName: "Print", machineGroup: "print" },
    { stepName: "Wash", machineGroup: "wash" },
    { stepName: "Dry", machineGroup: "dry" },
    { stepName: "Finish", machineGroup: "finish" },
  ],
  Reactive: [
    { stepName: "Pre-treat", machineGroup: "wash" },
    { stepName: "Print", machineGroup: "print" },
    { stepName: "Steam", machineGroup: "steam" },
    { stepName: "Wash", machineGroup: "wash" },
    { stepName: "Dry", machineGroup: "dry" },
    { stepName: "QC", machineGroup: "qc" },
  ],
  Acid: [
    { stepName: "Pre-treat", machineGroup: "wash" },
    { stepName: "Print", machineGroup: "print" },
    { stepName: "Steam", machineGroup: "steam" },
    { stepName: "Wash", machineGroup: "wash" },
    { stepName: "Dry", machineGroup: "dry" },
    { stepName: "QC", machineGroup: "qc" },
  ],
  Disperse: [
    { stepName: "Pre-treat", machineGroup: "wash" },
    { stepName: "Print", machineGroup: "print" },
    { stepName: "Heat Set", machineGroup: "dry" },
    { stepName: "Wash", machineGroup: "wash" },
    { stepName: "Dry", machineGroup: "dry" },
    { stepName: "QC", machineGroup: "qc" },
  ],
};

// ─── Scoring Functions ────────────────────────────────────────────

export function calcUrgency(dueDate: string): number {
  const now = new Date();
  const due = new Date(dueDate);
  const daysUntilDue = Math.max(
    0,
    (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (daysUntilDue >= 30) return 0;
  return 1 - daysUntilDue / 30;
}

export function calcShortJobScore(fabricLength: number): number {
  // Assume max job is 1000 meters
  const maxLength = 1000;
  return Math.max(0, 1 - fabricLength / maxLength);
}

// ─── Main Scheduler ──────────────────────────────────────────────

export function scheduleOrders(orders: OrderInput[]): ScheduledBlock[] {
  if (orders.length === 0) return [];

  // 1. Score each order
  const scoredOrders = orders.map((order) => {
    const urgency = calcUrgency(order.dueDate);
    const priorityScore = (order.priority || 5) / 10;
    const shortJobScore = calcShortJobScore(order.fabricLength);
    const totalScore =
      urgency * 0.6 + priorityScore * 0.3 + shortJobScore * 0.1;
    return { ...order, totalScore };
  });

  // 2. Sort descending by score
  scoredOrders.sort((a, b) => b.totalScore - a.totalScore);

  // 3. Track machine availability (minutes from epoch 0)
  const machineAvailableAt: Record<string, number> = {};
  ALL_MACHINES.forEach((m) => {
    machineAvailableAt[m] = 0;
  });

  const blocks: ScheduledBlock[] = [];

  // Track per-order previous step end time
  for (const order of scoredOrders) {
    const steps = ROUTE_STEPS[order.route];
    let prevStepEndTime = 0;

    for (const step of steps) {
      const machines = MACHINE_GROUPS[step.machineGroup];
      const speed = MACHINE_SPEEDS[machines[0]];
      const duration = Math.max(1, Math.ceil(order.fabricLength / speed));

      // Pick least-busy machine
      let bestMachine = machines[0];
      let bestAvail = machineAvailableAt[machines[0]];
      for (const m of machines) {
        if (machineAvailableAt[m] < bestAvail) {
          bestMachine = m;
          bestAvail = machineAvailableAt[m];
        }
      }

      const startTime = Math.max(machineAvailableAt[bestMachine], prevStepEndTime);
      const endTime = startTime + duration;

      machineAvailableAt[bestMachine] = endTime;
      prevStepEndTime = endTime;

      blocks.push({
        orderId: order.orderId,
        stepName: step.stepName,
        machine: bestMachine,
        startTime,
        endTime,
        status: "scheduled",
      });
    }
  }

  // 4. Batch grouping: tag same-route orders within 60min of each other
  const orderRoutes = new Map<string, OrderRoute>();
  scoredOrders.forEach((o) => orderRoutes.set(o.orderId, o.route));

  const orderFirstStart = new Map<string, number>();
  blocks.forEach((b) => {
    if (!orderFirstStart.has(b.orderId) || b.startTime < orderFirstStart.get(b.orderId)!) {
      orderFirstStart.set(b.orderId, b.startTime);
    }
  });

  // Group by route
  const routeGroups = new Map<OrderRoute, string[]>();
  for (const [orderId, route] of orderRoutes) {
    if (!routeGroups.has(route)) routeGroups.set(route, []);
    routeGroups.get(route)!.push(orderId);
  }

  let batchCounter = 0;
  const orderBatchMap = new Map<string, string>();

  for (const [route, orderIds] of routeGroups) {
    // Sort by start time
    orderIds.sort(
      (a, b) => (orderFirstStart.get(a) || 0) - (orderFirstStart.get(b) || 0)
    );

    let currentBatchOrders: string[] = [];
    let batchStart = orderFirstStart.get(orderIds[0]) || 0;

    for (const oid of orderIds) {
      const start = orderFirstStart.get(oid) || 0;
      if (start - batchStart <= 60 && currentBatchOrders.length > 0) {
        currentBatchOrders.push(oid);
      } else {
        // Flush previous batch if it has 2+ orders
        if (currentBatchOrders.length >= 2) {
          batchCounter++;
          const batchName = `${route}-Batch-${batchCounter}`;
          currentBatchOrders.forEach((o) => orderBatchMap.set(o, batchName));
        }
        currentBatchOrders = [oid];
        batchStart = start;
      }
    }
    // Flush last batch
    if (currentBatchOrders.length >= 2) {
      batchCounter++;
      const batchName = `${route}-Batch-${batchCounter}`;
      currentBatchOrders.forEach((o) => orderBatchMap.set(o, batchName));
    }
  }

  // Apply batch groups to blocks
  for (const block of blocks) {
    const batch = orderBatchMap.get(block.orderId);
    if (batch) {
      block.batchGroup = batch;
    }
  }

  return blocks;
}

// ─── Analytics ────────────────────────────────────────────────────

export function detectBottlenecks(blocks: ScheduledBlock[]): string[] {
  if (blocks.length === 0) return [];

  const machineBusy: Record<string, number> = {};
  let maxEnd = 0;

  for (const b of blocks) {
    if (!machineBusy[b.machine]) machineBusy[b.machine] = 0;
    machineBusy[b.machine] += b.endTime - b.startTime;
    if (b.endTime > maxEnd) maxEnd = b.endTime;
  }

  if (maxEnd === 0) return [];

  const bottlenecks: string[] = [];
  for (const machine of ALL_MACHINES) {
    const busy = machineBusy[machine] || 0;
    const utilization = busy / maxEnd;
    if (utilization > 0.8) {
      bottlenecks.push(machine);
    }
  }

  return bottlenecks;
}

export function calcMachineUtilization(
  blocks: ScheduledBlock[]
): Record<string, number> {
  const result: Record<string, number> = {};
  ALL_MACHINES.forEach((m) => {
    result[m] = 0;
  });

  if (blocks.length === 0) return result;

  let maxEnd = 0;
  const machineBusy: Record<string, number> = {};

  for (const b of blocks) {
    if (!machineBusy[b.machine]) machineBusy[b.machine] = 0;
    machineBusy[b.machine] += b.endTime - b.startTime;
    if (b.endTime > maxEnd) maxEnd = b.endTime;
  }

  if (maxEnd === 0) return result;

  for (const machine of ALL_MACHINES) {
    const busy = machineBusy[machine] || 0;
    result[machine] = Math.round((busy / maxEnd) * 100);
  }

  return result;
}
