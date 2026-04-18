import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { createOrder } from "@/hooks/use-orders";
import type { OrderRoute } from "@/lib/firestore-types";

const orderSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  customerName: z.string().min(1, "Customer name is required"),
  fabricType: z.string().min(1, "Fabric type is required"),
  fabricLength: z.string().min(1, "Length is required").refine(
    (val) => !isNaN(Number(val)) && Number(val) > 0,
    { message: "Must be a positive number" }
  ),
  route: z.enum(["PSS", "PD", "Reactive", "Acid", "Disperse"]),
  dueDate: z.string().min(1, "Due date is required"),
  priority: z.string().optional(),
  notes: z.string().optional(),
});

type OrderFormValues = z.infer<typeof orderSchema>;

export function CreateOrderDialog() {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      orderId: "",
      customerName: "",
      fabricType: "",
      fabricLength: "",
      route: undefined,
      dueDate: "",
      priority: "",
      notes: "",
    },
  });

  const routeValue = watch("route");

  const onSubmit = useCallback(
    async (data: OrderFormValues) => {
      setSubmitting(true);
      try {
        await createOrder({
          orderId: data.orderId,
          customerName: data.customerName,
          fabricType: data.fabricType,
          fabricLength: Number(data.fabricLength),
          route: data.route as OrderRoute,
          dueDate: data.dueDate,
          priority:
            data.priority && data.priority !== ""
              ? Number(data.priority)
              : undefined,
          notes: data.notes || undefined,
        });
        toast.success("Order created successfully");
        reset();
        setOpen(false);
      } catch (err) {
        if (err instanceof Error && err.message === "CONFLICT") {
          toast.error("Order ID already exists");
        } else {
          toast.error("Failed to create order");
        }
      } finally {
        setSubmitting(false);
      }
    },
    [reset]
  );

  const today = new Date().toISOString().split("T")[0];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          New Order
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Order</DialogTitle>
          <DialogDescription>
            Fill in the details below to create a new production order.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="orderId">Order ID *</Label>
              <Input
                id="orderId"
                placeholder="e.g. ORD-001"
                {...register("orderId")}
              />
              {errors.orderId && (
                <p className="text-xs text-destructive">
                  {errors.orderId.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerName">Customer Name *</Label>
              <Input
                id="customerName"
                placeholder="Customer name"
                {...register("customerName")}
              />
              {errors.customerName && (
                <p className="text-xs text-destructive">
                  {errors.customerName.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fabricType">Fabric Type *</Label>
              <Input
                id="fabricType"
                placeholder="e.g. Cotton, Silk"
                {...register("fabricType")}
              />
              {errors.fabricType && (
                <p className="text-xs text-destructive">
                  {errors.fabricType.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="fabricLength">Length (meters) *</Label>
              <Input
                id="fabricLength"
                type="number"
                step="0.1"
                min="0.1"
                placeholder="Meters"
                {...register("fabricLength")}
              />
              {errors.fabricLength && (
                <p className="text-xs text-destructive">
                  {errors.fabricLength.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Route *</Label>
              <Select
                value={routeValue}
                onValueChange={(val) =>
                  setValue("route", val as OrderRoute, { shouldValidate: true })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select route" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PSS">PSS</SelectItem>
                  <SelectItem value="PD">PD</SelectItem>
                  <SelectItem value="Reactive">Reactive</SelectItem>
                  <SelectItem value="Acid">Acid</SelectItem>
                  <SelectItem value="Disperse">Disperse</SelectItem>
                </SelectContent>
              </Select>
              {errors.route && (
                <p className="text-xs text-destructive">
                  {errors.route.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date *</Label>
              <Input
                id="dueDate"
                type="date"
                min={today}
                {...register("dueDate")}
              />
              {errors.dueDate && (
                <p className="text-xs text-destructive">
                  {errors.dueDate.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority (1–10)</Label>
              <Input
                id="priority"
                type="number"
                min="1"
                max="10"
                placeholder="Optional"
                {...register("priority")}
              />
              {errors.priority && (
                <p className="text-xs text-destructive">
                  {errors.priority.message}
                </p>
              )}
            </div>
            <div />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Additional notes (optional)"
              rows={3}
              {...register("notes")}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create Order"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
