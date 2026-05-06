import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import { Link } from "react-router-dom";
import { Loader2, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/context/CartContext";
import ProductCard from "@/components/ProductCard";

export default function WishlistPage() {
  const { wishlist } = useCart();
  
  const { data: productsData, isLoading } = useQuery({
    queryKey: ['wishlist-products', wishlist],
    queryFn: async () => {
       if (wishlist.length === 0) return [];
       const res = await fetchApi(`/products?ids=${wishlist.join(',')}&limit=100`);
       return res.products;
    },
    enabled: wishlist.length > 0
  });

  const wishlistProducts = productsData || [];

  if (isLoading) {
    return (
       <div className="container mx-auto px-4 py-32 flex justify-center">
          <Loader2 className="animate-spin text-muted-foreground" size={32} />
       </div>
    );
  }

  if (wishlistProducts.length === 0) {
    return (
      <div className="container mx-auto px-4 py-24 text-center">
        <Heart size={48} className="mx-auto mb-6 text-muted-foreground" />
        <h1 className="text-display text-2xl mb-4">Your wishlist is empty</h1>
        <p className="text-body text-muted-foreground mb-8">Save pieces you love for later.</p>
        <Link to="/shop">
          <Button className="rounded-none px-8 py-6 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90">
            Browse Collection
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-display text-3xl mb-10">Wishlist</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {wishlistProducts.map((p, i) => (
          <ProductCard key={p.id} product={p} index={i} />
        ))}
      </div>
    </div>
  );
}
