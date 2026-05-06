import { useCart } from "@/context/CartContext";
import { Link } from "react-router-dom";
import { Minus, Plus, X, ArrowLeft, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { getImageUrl } from "@/lib/api";

export default function CartPage() {
  const { items, removeItem, updateQuantity, totalPrice, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <ShoppingBag size={48} className="mx-auto mb-6 text-muted-foreground" />
        <h1 className="text-display text-2xl mb-4">Your cart is empty</h1>
        <p className="text-body text-muted-foreground mb-8">Discover our collection and add something you love.</p>
        <Link to="/shop">
          <Button className="rounded-none px-8 py-6 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90">
            Continue Shopping
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <Link to="/shop" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-body text-sm mb-8">
        <ArrowLeft size={14} /> Continue Shopping
      </Link>
      <h1 className="text-display text-3xl mb-10">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Items */}
        <div className="lg:col-span-2 space-y-6">
          {items.map((item, i) => (
            <motion.div
              key={`${item.product.id}-${item.size}-${item.color}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex gap-4 pb-6 border-b border-border"
            >
              <Link to={`/product/${item.product.id}`} className="w-24 h-32 bg-secondary flex-shrink-0 overflow-hidden">
                <img src={getImageUrl(item.product.image)} alt={item.product.name} className="w-full h-full object-cover" />
              </Link>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-body text-sm font-medium">{item.product.name}</h3>
                    <p className="text-body text-xs text-muted-foreground mt-1">{item.size} / {item.color}</p>
                  </div>
                  <button onClick={() => removeItem(item.product.id, item.size, item.color)} className="text-muted-foreground hover:text-foreground">
                    <X size={16} />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center border border-border">
                    <button onClick={() => updateQuantity(item.product.id, item.size, item.color, item.quantity - 1)} className="p-2 hover:bg-secondary transition-colors">
                      <Minus size={12} />
                    </button>
                    <span className="px-4 text-body text-sm">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.product.id, item.size, item.color, item.quantity + 1)} className="p-2 hover:bg-secondary transition-colors">
                      <Plus size={12} />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="text-body text-[10px] text-muted-foreground uppercase mb-1">${item.product.price} each</p>
                    <span className="text-body text-sm font-medium tracking-tight">Total: ${item.product.price * item.quantity}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Summary */}
        <div className="bg-secondary/50 p-8 h-fit">
          <h2 className="text-display text-lg mb-6">Order Summary</h2>
          <div className="space-y-3 text-body text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>${totalPrice}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span>Complimentary</span></div>
          </div>
          <div className="border-t border-border mt-6 pt-6 flex justify-between text-body font-medium">
            <span>Total</span>
            <span>${totalPrice}</span>
          </div>
          <Link to="/checkout">
            <Button className="w-full mt-6 rounded-none py-6 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90">
              Checkout
            </Button>
          </Link>
          <button onClick={clearCart} className="w-full mt-3 text-body text-xs text-muted-foreground hover:text-foreground transition-colors text-center">
            Clear Cart
          </button>
        </div>
      </div>
    </div>
  );
}
