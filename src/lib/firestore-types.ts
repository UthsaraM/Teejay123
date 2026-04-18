import type { Timestamp } from "firebase/firestore";

export interface UserDoc {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  lastLogin: Timestamp;
}

export type OrderRoute = "PSS" | "PD" | "Reactive" | "Acid" | "Disperse";
export type OrderStatus = "pending" | "scheduled" | "in_progress" | "completed" | "delayed";
export type ScheduleStatus = "scheduled" | "running" | "completed" | "delayed";

export interface OrderDoc {
  orderId: string;
  customerName: string;
  fabricType: string;
  fabricLength: number;
  route: OrderRoute;
  dueDate: string;
  status: OrderStatus;
  priority?: number;
  notes?: string;
  createdAt: Timestamp;
}

export interface OrderWithId extends OrderDoc {
  id: string;
}

export interface ScheduleDoc {
  orderId: string;
  stepName: string;
  machine: string;
  startTime: number;
  endTime: number;
  status: ScheduleStatus;
  batchGroup?: string;
}

export interface ScheduleWithId extends ScheduleDoc {
  id: string;
}

export interface OrderStats {
  total: number;
  pending: number;
  scheduled: number;
  in_progress: number;
  completed: number;
  delayed: number;
}
