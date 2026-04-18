import { useState, useEffect, useCallback } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type {
  OrderDoc,
  OrderWithId,
  OrderStatus,
  OrderStats,
} from "@/lib/firestore-types";

const ORDERS_COLLECTION = "orders";

export function useOrders(statusFilter?: OrderStatus) {
  const [orders, setOrders] = useState<OrderWithId[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const colRef = collection(db, ORDERS_COLLECTION);
    const q = statusFilter
      ? query(colRef, where("status", "==", statusFilter), orderBy("createdAt", "desc"))
      : query(colRef, orderBy("createdAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as OrderWithId[];
      setOrders(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [statusFilter]);

  return { orders, loading };
}

export function useOrderStats() {
  const [stats, setStats] = useState<OrderStats>({
    total: 0,
    pending: 0,
    scheduled: 0,
    in_progress: 0,
    completed: 0,
    delayed: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const colRef = collection(db, ORDERS_COLLECTION);
    const q = query(colRef);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const counts: OrderStats = {
        total: 0,
        pending: 0,
        scheduled: 0,
        in_progress: 0,
        completed: 0,
        delayed: 0,
      };
      snapshot.docs.forEach((d) => {
        const data = d.data() as OrderDoc;
        counts.total++;
        counts[data.status]++;
      });
      setStats(counts);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { stats, loading };
}

export async function createOrder(
  data: Omit<OrderDoc, "createdAt" | "status">
): Promise<string> {
  const colRef = collection(db, ORDERS_COLLECTION);
  const existingQuery = query(colRef, where("orderId", "==", data.orderId));
  const existing = await getDocs(existingQuery);

  if (!existing.empty) {
    throw new Error("CONFLICT");
  }

  const docRef = await addDoc(colRef, {
    ...data,
    status: "pending" as OrderStatus,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updateOrder(
  id: string,
  data: Partial<Omit<OrderDoc, "createdAt">>
): Promise<void> {
  const docRef = doc(db, ORDERS_COLLECTION, id);
  await updateDoc(docRef, data);
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<void> {
  const docRef = doc(db, ORDERS_COLLECTION, id);
  await updateDoc(docRef, { status });
}

export async function deleteOrder(id: string): Promise<void> {
  const docRef = doc(db, ORDERS_COLLECTION, id);
  await deleteDoc(docRef);
}

export const fetchOrdersByStatus = async (
  ...statuses: OrderStatus[]
): Promise<OrderWithId[]> => {
  const colRef = collection(db, ORDERS_COLLECTION);
  const q =
    statuses.length > 0
      ? query(colRef, where("status", "in", statuses))
      : query(colRef);
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({
    id: d.id,
    ...d.data(),
  })) as OrderWithId[];
};
