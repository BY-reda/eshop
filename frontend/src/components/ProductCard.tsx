import { Link } from "react-router-dom";
import { Heart, Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/data/products";
import { motion } from "framer-motion";
import { getImageUrl } from "@/lib/api";

interface Props {
  product: Product;
  index?: number;
}

export default function ProductCard({ product, index = 0 }: Props) {
  const { toggleWishlist, isInWishlist } = useCart();
  const wishlisted = isInWishlist(product.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05 }}
      className="group relative"
    >
      <Link to={`/product/${product.id}`} className="block">
        <div className="relative aspect-[3/4] bg-muted/30 overflow-hidden mb-6 rounded-[2rem] border border-border/50 group-hover:border-primary/30 transition-all duration-500">
          <motion.img
            src={getImageUrl(product.image)}
            alt={product.name}
            className="w-full h-full object-cover"
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            loading="lazy"
          />
          
          {/* Status Badges */}
          <div className="absolute top-5 left-5 flex flex-col gap-2">
            {product.isNew && (
              <span className="bg-primary text-white text-[8px] tracking-[0.3em] uppercase px-3 py-1.5 font-bold rounded-full shadow-lg shadow-primary/20">
                New
              </span>
            )}
          </div>

          {/* Wishlist Button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              toggleWishlist(product.id);
            }}
            className="absolute top-5 right-5 w-10 h-10 bg-white/10 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/20 hover:bg-white hover:text-black transition-all duration-300 hover:scale-110 shadow-xl"
            aria-label="Add to wishlist"
          >
            <Heart size={16} className={wishlisted ? "fill-current text-primary" : "text-white"} />
          </button>

          {/* Action Hover */}
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-6">
             <div className="w-full py-4 bg-white text-black text-[10px] font-bold uppercase tracking-[0.3em] text-center rounded-2xl transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                Quick View
             </div>
          </div>
        </div>
      </Link>

      <div className="space-y-2 px-2">
        <div className="flex justify-between items-start gap-4">
           <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors leading-tight">
             {product.name}
           </h3>
           <p className="text-sm font-bold text-foreground">${product.price}</p>
        </div>
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Available in {product.colors?.length || 0} Colors</p>
      </div>
    </motion.div>
  );
}
