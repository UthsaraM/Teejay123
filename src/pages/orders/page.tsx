import { useState, useMemo } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { Trash2, Search, ClipboardList } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrders, deleteOrder } from "@/hooks/use-orders";
import { StatusBadge, RouteBadge } from "./_components/order-badges";
import { CreateOrderDialog } from "./_components/create-order-dialog";
import type { OrderRoute, OrderStatus } from "@/lib/firestore-types";

export default function OrdersPage() {
  const { orders, loading } = useOrders();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [routeFilter, setRouteFilter] = useState<string>("all");

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        !searchTerm ||
        order.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customerName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      const matchesRoute =
        routeFilter === "all" || order.route === routeFilter;

      return matchesSearch && matchesStatus && matchesRoute;
    });
  }, [orders, searchTerm, statusFilter, routeFilter]);

  const handleDelete = async (id: string, orderId: string) => {
    if (!window.confirm(`Delete order ${orderId}? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteOrder(id);
      toast.success(`Order ${orderId} deleted`);
    } catch {
      toast.error("Failed to delete order");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
          <p className="text-muted-foreground mt-1">
            Manage production orders and track their progress
          </p>
        </div>
        <CreateOrderDialog />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by Order ID or Customer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="delayed">Delayed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={routeFilter} onValueChange={setRouteFilter}>
          <SelectTrigger className="w-full sm:w-[140px]">
            <SelectValue placeholder="Route" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Routes</SelectItem>
            <SelectItem value="PSS">PSS</SelectItem>
            <SelectItem value="PD">PD</SelectItem>
            <SelectItem value="Reactive">Reactive</SelectItem>
            <SelectItem value="Acid">Acid</SelectItem>
            <SelectItem value="Disperse">Disperse</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-semibold">Order ID</TableHead>
              <TableHead className="font-semibold">Customer</TableHead>
              <TableHead className="font-semibold hidden sm:table-cell">
                Fabric Type
              </TableHead>
              <TableHead className="font-semibold hidden md:table-cell text-right">
                Length (m)
              </TableHead>
              <TableHead className="font-semibold">Route</TableHead>
              <TableHead className="font-semibold hidden lg:table-cell">
                Due Date
              </TableHead>
              <TableHead className="font-semibold">Status</TableHead>
              <TableHead className="font-semibold w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-48">
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
                      <ClipboardList className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <p className="text-lg font-medium">No orders found</p>
                    <p className="text-muted-foreground mt-1">
                      {orders.length === 0
                        ? "Create your first order to get started"
                        : "Try adjusting your filters"}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => (
                <TableRow
                  key={order.id}
                  className="hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="font-mono font-medium text-sm">
                    {order.orderId}
                  </TableCell>
                  <TableCell>{order.customerName}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {order.fabricType}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-right tabular-nums">
                    {order.fabricLength}
                  </TableCell>
                  <TableCell>
                    <RouteBadge route={order.route as OrderRoute} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell text-muted-foreground">
                    {order.dueDate
                      ? format(new Date(order.dueDate), "MMM dd, yyyy")
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={order.status as OrderStatus} />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(order.id, order.orderId)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Summary */}
      {!loading && filteredOrders.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Showing {filteredOrders.length} of {orders.length} orders
        </p>
      )}
    </div>
  );
}
