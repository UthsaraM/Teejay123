import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  onSnapshot,
  writeBatch,
  doc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type {
  ScheduleDoc,
  ScheduleWithId,
  ScheduleStatus,
} from "@/lib/firestore-types";

const SCHEDULES_COLLECTION = "schedules";
const ORDERS_COLLECTION = "orders";

export function useSchedules() {
  const [schedules, setSchedules] = useState<ScheduleWithId[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const colRef = collection(db, SCHEDULES_COLLECTION);
    const q = query(colRef);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as ScheduleWithId[];
      setSchedules(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { schedules, loading };
}

export function useSchedulesByOrder(orderId: string) {
  const [schedules, setSchedules] = useState<ScheduleWithId[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) {
      setSchedules([]);
      setLoading(false);
      return;
    }

    const colRef = collection(db, SCHEDULES_COLLECTION);
    const q = query(colRef, where("orderId", "==", orderId));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as ScheduleWithId[];
      setSchedules(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [orderId]);

  return { schedules, loading };
}

export async function clearAndInsertSchedule(
  blocks: ScheduleDoc[],
  orderIds: string[]
): Promise<void> {
  const colRef = collection(db, SCHEDULES_COLLECTION);
  const existingDocs = await getDocs(colRef);

  const batch = writeBatch(db);

  // Delete all existing schedule records
  existingDocs.docs.forEach((d) => {
    batch.delete(d.ref);
  });

  // Insert new blocks
  blocks.forEach((block) => {
    const newRef = doc(colRef);
    batch.set(newRef, block);
  });

  // Update all scheduled order statuses
  const ordersColRef = collection(db, ORDERS_COLLECTION);
  const uniqueOrderIds = [...new Set(orderIds)];

  for (const orderId of uniqueOrderIds) {
    const orderQuery = query(ordersColRef, where("orderId", "==", orderId));
    const orderSnap = await getDocs(orderQuery);
    orderSnap.docs.forEach((d) => {
      batch.update(d.ref, { status: "scheduled" });
    });
  }

  await batch.commit();
}

export async function updateBlockStatus(
  blockId: string,
  status: ScheduleStatus,
  orderId: string
): Promise<void> {
  const blockRef = doc(db, SCHEDULES_COLLECTION, blockId);
  await updateDoc(blockRef, { status });

  // Check all blocks for this order to determine order status
  const colRef = collection(db, SCHEDULES_COLLECTION);
  const q = query(colRef, where("orderId", "==", orderId));
  const snapshot = await getDocs(q);

  const allStatuses = snapshot.docs.map((d) => {
    const data = d.data() as ScheduleDoc;
    if (d.id === blockId) return status;
    return data.status;
  });

  // Find the order document
  const ordersColRef = collection(db, ORDERS_COLLECTION);
  const orderQuery = query(ordersColRef, where("orderId", "==", orderId));
  const orderSnap = await getDocs(orderQuery);

  if (orderSnap.empty) return;
  const orderRef = orderSnap.docs[0].ref;

  if (allStatuses.every((s) => s === "completed")) {
    await updateDoc(orderRef, { status: "completed" });
  } else if (allStatuses.some((s) => s === "delayed")) {
    await updateDoc(orderRef, { status: "delayed" });
  } else if (allStatuses.some((s) => s === "running")) {
    await updateDoc(orderRef, { status: "in_progress" });
  }
}
