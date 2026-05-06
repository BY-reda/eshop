import { useState } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { fetchApi, getImageUrl } from "@/lib/api";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCart();
  const { user, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [form, setForm] = useState({
    shippingName: user?.fullName || "",
    shippingEmail: user?.email || "",
    shippingPhone: "",
    shippingAddress: "",
    shippingCity: "",
    shippingPostalCode: "",
    shippingCountry: "USA",
    notes: ""
  });

  if (authLoading) return <div className="flex h-screen items-center justify-center">Loading auth...</div>;
  
  // Allow guest checkout, no login redirect needed.

  // Handle empty cart
  if (items.length === 0 && !orderId) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <h1 className="text-display text-2xl mb-4">Your cart is empty</h1>
        <Link to="/shop">
          <Button variant="outline" className="rounded-none px-8 py-6 text-xs tracking-[0.2em] uppercase">
            Start Shopping
          </Button>
        </Link>
      </div>
    );
  }

  // Success state
  if (orderId) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md mx-auto"
        >
          <CheckCircle2 size={64} className="mx-auto mb-6 text-accent" />
          <h1 className="text-display text-3xl mb-4">Order Confirmed</h1>
          <p className="text-body text-muted-foreground mb-2">Thank you for your purchase.</p>
          <p className="text-body text-sm font-medium mb-8">Order ID: {orderId}</p>
          <Link to="/shop">
            <Button className="rounded-none px-8 py-6 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90">
              Back to Shop
            </Button>
          </Link>
        </motion.div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload = {
        ...form,
        clearCart: true,
        items: items.map(item => ({
          productId: item.product.id,
          quantity: item.quantity,
          size: item.size,
          color: item.color
        }))
      };

      const response = await fetchApi("/orders", {
        method: "POST",
        body: JSON.stringify(payload)
      });

      setOrderId(response.order.id);
      clearCart();
      toast.success("Order placed successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to place order");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <Link to="/cart" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-body text-sm mb-8">
        <ArrowLeft size={14} /> Back to Cart
      </Link>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
        {/* Checkout Form */}
        <div className="space-y-8">
          <h1 className="text-display text-3xl">Shipping Details</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Full Name</label>
                <Input 
                  required 
                  value={form.shippingName} 
                  onChange={e => setForm(f => ({ ...f, shippingName: e.target.value }))}
                  className="rounded-none"
                />
              </div>
              <div>
                <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Phone Number</label>
                <Input 
                  required 
                  value={form.shippingPhone} 
                  onChange={e => setForm(f => ({ ...f, shippingPhone: e.target.value }))}
                  className="rounded-none"
                />
              </div>
            </div>

            <div>
              <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Email Address</label>
              <Input 
                required 
                type="email"
                value={form.shippingEmail} 
                onChange={e => setForm(f => ({ ...f, shippingEmail: e.target.value }))}
                className="rounded-none"
                placeholder="For order confirmation"
              />
            </div>

            <div>
              <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Address</label>
              <Input 
                required 
                value={form.shippingAddress} 
                onChange={e => setForm(f => ({ ...f, shippingAddress: e.target.value }))}
                className="rounded-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1">
                <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">City</label>
                <Input 
                  required 
                  value={form.shippingCity} 
                  onChange={e => setForm(f => ({ ...f, shippingCity: e.target.value }))}
                  className="rounded-none"
                />
              </div>
              <div>
                <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Postal Code</label>
                <Input 
                  required 
                  value={form.shippingPostalCode} 
                  onChange={e => setForm(f => ({ ...f, shippingPostalCode: e.target.value }))}
                  className="rounded-none"
                />
              </div>
              <div>
                <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Country</label>
                <Input 
                  required 
                  value={form.shippingCountry} 
                  onChange={e => setForm(f => ({ ...f, shippingCountry: e.target.value }))}
                  className="rounded-none"
                />
              </div>
            </div>

            <div>
              <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Notes (Optional)</label>
              <Textarea 
                value={form.notes} 
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                className="rounded-none min-h-[100px]"
                placeholder="Apartment code, gate info, etc."
              />
            </div>

            <Button 
              type="submit" 
              disabled={loading}
              className="w-full rounded-none py-7 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90 font-medium"
            >
              {loading ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              {loading ? "Processing..." : "Place Order"}
            </Button>
          </form>
        </div>

        {/* Order Summary */}
        <div className="bg-secondary/50 p-8 h-fit">
          <h2 className="text-display text-lg mb-8 uppercase tracking-widest">Your Selection</h2>
          <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2">
            {items.map(item => (
              <div key={`${item.product.id}-${item.size}-${item.color}`} className="flex gap-4">
                <div className="w-16 h-20 bg-muted overflow-hidden flex-shrink-0">
                  <img src={getImageUrl(item.product.image)} alt={item.product.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <h3 className="text-body text-xs font-medium uppercase tracking-wider">{item.product.name}</h3>
                  <p className="text-body text-[10px] text-muted-foreground mt-1 uppercase">
                    {item.size} / {item.color} × {item.quantity}
                  </p>
                  <p className="text-body text-xs mt-1 font-medium">${item.product.price * item.quantity}</p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="border-t border-border mt-8 pt-8 space-y-3">
            <div className="flex justify-between text-body text-xs text-muted-foreground uppercase tracking-widest">
              <span>Subtotal</span>
              <span>${totalPrice}</span>
            </div>
            <div className="flex justify-between text-body text-xs text-muted-foreground uppercase tracking-widest">
              <span>Shipping</span>
              <span>Complimentary</span>
            </div>
            <div className="flex justify-between text-body text-sm font-medium pt-3 uppercase tracking-widest">
              <span>Order Total</span>
              <span>${totalPrice}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
