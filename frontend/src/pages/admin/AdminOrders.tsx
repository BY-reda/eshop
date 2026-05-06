import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Loader2, Eye, Clock, Truck, CheckCircle2, XCircle, User, MapPin, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";

interface Order {
  id: string;
  total: number;
  status: OrderStatus;
  shipping_name: string;
  shipping_city: string;
  shipping_country: string;
  email: string;
  full_name: string;
  created_at: string;
}

export default function AdminOrders() {
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const res = await fetchApi('/orders/admin/all');
      return res.orders as Order[];
    }
  });

  const { data: orderDetails, isLoading: detailsLoading } = useQuery({
    queryKey: ['order-details', selectedOrder],
    queryFn: async () => {
      if (!selectedOrder) return null;
      const res = await fetchApi(`/orders/${selectedOrder}`);
      return res.order;
    },
    enabled: !!selectedOrder
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => 
      fetchApi(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-details', selectedOrder] });
      toast.success("Order status updated");
    },
    onError: (err: any) => toast.error(err.message)
  });

  const getStatusStyles = (status: OrderStatus) => {
    switch (status) {
      case "pending": return "bg-yellow-500/10 text-yellow-600 border-yellow-200";
      case "confirmed": return "bg-blue-500/10 text-blue-600 border-blue-200";
      case "processing": return "bg-purple-500/10 text-purple-600 border-purple-200";
      case "shipped": return "bg-indigo-500/10 text-indigo-600 border-indigo-200";
      case "delivered": return "bg-emerald-500/10 text-emerald-600 border-emerald-200";
      case "cancelled": return "bg-rose-500/10 text-rose-600 border-rose-200";
      default: return "bg-muted text-muted-foreground border-border";
    }
  };

  const orders = data || [];

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-display text-4xl tracking-tight">Orders Management</h1>
        <p className="text-muted-foreground text-sm font-light tracking-wide italic">"Every parcel tells a story of trust."</p>
      </div>

      <div className="bg-card/40 backdrop-blur-xl border border-border/50 overflow-hidden shadow-2xl">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-b border-border bg-muted/20">
              <TableHead className="text-body text-[10px] tracking-widest uppercase py-6 pl-8">Order REFERENCE</TableHead>
              <TableHead className="text-body text-[10px] tracking-widest uppercase py-6">Customer</TableHead>
              <TableHead className="text-body text-[10px] tracking-widest uppercase py-6">Fulfillment Date</TableHead>
              <TableHead className="text-body text-[10px] tracking-widest uppercase py-6">Total (USD)</TableHead>
              <TableHead className="text-body text-[10px] tracking-widest uppercase py-6">Status</TableHead>
              <TableHead className="text-body text-[10px] tracking-widest uppercase py-6 pr-8 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-32">
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 className="animate-spin text-muted-foreground" size={24} />
                    <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Gathering shipments...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-32">
                  <ShoppingBag size={48} className="mx-auto mb-6 text-muted-foreground/20" />
                  <p className="text-display text-xl text-muted-foreground font-light italic">The ledger is currently silent.</p>
                </TableCell>
              </TableRow>
            ) : orders.map(order => (
              <TableRow key={order.id} className="group border-b border-border/30 hover:bg-foreground/[0.02] transition-colors">
                <TableCell className="pl-8 py-6 font-mono text-[10px] text-muted-foreground">
                  #{order.id.slice(0, 8).toUpperCase()}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-body text-sm font-medium">{order.shipping_name}</span>
                    <span className="text-[10px] text-muted-foreground tracking-tight lowercase font-light">{order.email}</span>
                  </div>
                </TableCell>
                <TableCell className="text-body text-xs text-muted-foreground">
                  {format(new Date(order.created_at), "MMM d, yyyy")}
                </TableCell>
                <TableCell className="text-body text-sm font-medium">
                  ${Number(order.total).toLocaleString()}
                </TableCell>
                <TableCell>
                  <div className={`inline-flex items-center px-2 py-0.5 rounded-none border text-[9px] font-bold tracking-[0.2em] uppercase ${getStatusStyles(order.status)}`}>
                    {order.status}
                  </div>
                </TableCell>
                <TableCell className="pr-8 text-right flex items-center justify-end gap-2">
                  {!order.full_name && (
                    <span className="bg-muted text-muted-foreground text-[8px] tracking-widest uppercase px-1.5 py-0.5 border border-border/50 font-bold" title="Guest Checkout">
                      Guest
                    </span>
                  )}
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => { setSelectedOrder(order.id); setDetailsOpen(true); }}
                    className="h-9 w-9 hover:bg-background border border-transparent hover:border-border transition-all duration-300"
                  >
                    <Eye size={14} className="text-muted-foreground group-hover:text-foreground" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-none border-border shadow-2xl p-0 overflow-hidden">
          {detailsLoading ? (
            <div className="py-40 flex flex-col items-center gap-4">
              <Loader2 className="animate-spin text-muted-foreground" />
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Opening Manifest...</span>
            </div>
          ) : orderDetails && (
            <div className="flex flex-col h-full">
              {/* Top Banner */}
              <div className="bg-muted px-8 py-6 border-b border-border flex justify-between items-center">
                <div className="space-y-1">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-[0.3em] font-bold">Order Manifest</p>
                  <h2 className="text-display text-xl">#{orderDetails.id.toUpperCase()}</h2>
                </div>
                <div className={`px-4 py-1.5 border text-[10px] font-bold tracking-[0.2em] uppercase ${getStatusStyles(orderDetails.status)}`}>
                  {orderDetails.status}
                </div>
              </div>

              <div className="p-8 space-y-10">
                {/* Actions & Summary Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                  <div className="md:col-span-2 space-y-8">
                    {/* Status Management */}
                    <div className="p-6 bg-card border border-border space-y-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Clock size={14} className="text-muted-foreground" />
                        <h4 className="text-[10px] text-muted-foreground uppercase tracking-[0.2em] font-bold">Update Logistics Status</h4>
                      </div>
                      <Select 
                        defaultValue={orderDetails.status} 
                        onValueChange={(val) => statusMutation.mutate({ id: orderDetails.id, status: val })}
                      >
                        <SelectTrigger className="w-full h-12 rounded-none text-xs tracking-[0.1em] uppercase bg-background border-border">
                          <SelectValue placeholder="Update Status" />
                        </SelectTrigger>
                        <SelectContent className="rounded-none border-border">
                          <SelectItem value="pending">PENDING</SelectItem>
                          <SelectItem value="confirmed">CONFIRMED</SelectItem>
                          <SelectItem value="processing">PROCESSING</SelectItem>
                          <SelectItem value="shipped">SHIPPED</SelectItem>
                          <SelectItem value="delivered">DELIVERED</SelectItem>
                          <SelectItem value="cancelled">CANCELLED</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Shipping Manifest */}
                    <div className="grid grid-cols-2 gap-8 px-4">
                       <div className="space-y-4">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <User size={14} />
                            <span className="text-[10px] uppercase tracking-[0.15em] font-bold">Customer Detail</span>
                          </div>
                          <div className="text-sm font-light space-y-1">
                            <p className="font-semibold text-lg">{orderDetails.shipping_name}</p>
                            <p className="text-muted-foreground">{orderDetails.email || "No email documented"}</p>
                            <p className="text-muted-foreground pt-1">{orderDetails.shipping_phone}</p>
                          </div>
                       </div>
                       <div className="space-y-4">
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <MapPin size={14} />
                            <span className="text-[10px] uppercase tracking-[0.15em] font-bold">Destination</span>
                          </div>
                          <div className="text-sm font-light space-y-1 leading-relaxed">
                            <p>{orderDetails.shipping_address}</p>
                            <p>{orderDetails.shipping_city}, {orderDetails.shipping_postal_code}</p>
                            <p className="uppercase tracking-widest text-[11px] pt-1">{orderDetails.shipping_country}</p>
                          </div>
                       </div>
                    </div>
                  </div>

                  {/* Financial Digest */}
                  <div className="bg-card border border-border p-6 space-y-6">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <CreditCard size={14} />
                      <span className="text-[10px] uppercase tracking-[0.15em] font-bold">Financial Digest</span>
                    </div>
                    
                    <div className="space-y-4 pt-2">
                       {orderDetails.items?.map((item: any) => (
                        <div key={item.id} className="flex justify-between items-start text-xs border-b border-border/30 pb-3 h-full">
                          <div className="flex-1 pr-2">
                             <p className="font-medium tracking-tight uppercase text-[10px] mb-1">{item.product_name}</p>
                             <p className="text-[9px] text-muted-foreground uppercase">{item.size} / {item.color} <span className="mx-1">×</span> {item.quantity}</p>
                          </div>
                          <p className="font-medium text-[10px] self-end">${(item.price * item.quantity).toLocaleString()}</p>
                        </div>
                       ))}
                       
                       <div className="flex flex-col gap-1 pt-4">
                          <div className="flex justify-between text-[10px] uppercase tracking-widest text-muted-foreground">
                             <span>Grand Total</span>
                          </div>
                          <div className="text-3xl font-light text-foreground">${Number(orderDetails.total).toLocaleString()}</div>
                       </div>
                    </div>
                  </div>
                </div>

                {orderDetails.notes && (
                  <div className="p-6 bg-muted/40 border-l-4 border-accent italic">
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2 font-bold not-italic">Customer Instruction</p>
                    <p className="text-sm text-body leading-relaxed">"{orderDetails.notes}"</p>
                  </div>
                )}
              </div>
              
              <div className="p-8 bg-muted/20 border-t border-border mt-auto flex justify-between items-center text-[10px] text-muted-foreground uppercase tracking-widest">
                <span>Placement Date: {format(new Date(orderDetails.created_at), "MMM d, yyyy HH:mm")}</span>
                <span className="font-bold underline cursor-pointer hover:text-foreground transition-colors">Generate Invoice PDF</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
