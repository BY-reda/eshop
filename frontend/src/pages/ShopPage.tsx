import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "@/components/ProductCard";
import ProductSkeleton from "@/components/ProductSkeleton";
import { Input } from "@/components/ui/input";
import { Search, Loader2, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") || "all";
  const filterNew = searchParams.get("filter") === "new";
  const [search, setSearch] = useState("");
  const { items: recentlyViewed } = useRecentlyViewed();

  const setCategory = (category: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (category === "all") {
      newParams.delete("category");
    } else {
      newParams.set("category", category);
    }
    // Clear filterNew if switching categories manually usually? 
    // Or keep it. Let's keep it but clear if "All" is clicked.
    if (category === "all") newParams.delete("filter");
    setSearchParams(newParams);
  };

  const { data: categoriesResponse } = useQuery({
     queryKey: ['categories'],
     queryFn: async () => fetchApi('/categories')
  });

  const categories = categoriesResponse?.categories || [];

  // Hit backend API with params
  const { data: productsData, isLoading } = useQuery({
    queryKey: ['products', selectedCategory, filterNew, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCategory !== "all") params.append("category", selectedCategory);
      if (filterNew) params.append("new", "true");
      if (search) params.append("search", search);
      params.append("limit", "100"); // Load max for now
      
      const res = await fetchApi(`/products?${params.toString()}`);
      return res.products;
    }
  });

  const filtered = productsData || [];

  return (
    <div className="container mx-auto px-6 py-20 min-h-screen">
      <div className="flex flex-col gap-8 mb-16">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
             <div className="w-8 h-[1px] bg-primary" />
             <span className="text-primary text-[10px] tracking-[0.4em] uppercase font-bold">Catalog</span>
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter">
            {filterNew ? "Latest Drops" : selectedCategory !== "all" ? categories.find((c: any) => c.slug === selectedCategory)?.name || "Shop" : "All Collections"}
          </h1>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setCategory("all")}
              className={`px-6 py-3 rounded-full text-[10px] tracking-widest uppercase font-bold transition-all border ${
                selectedCategory === "all"
                  ? "bg-primary border-primary text-white shadow-lg shadow-primary/20"
                  : "bg-card border-border/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              All
            </button>
            {categories.map((cat: any) => (
              <button
                key={cat.slug}
                onClick={() => setCategory(cat.slug)}
                className={`px-6 py-3 rounded-full text-[10px] tracking-widest uppercase font-bold transition-all border ${
                  selectedCategory === cat.slug
                    ? "bg-primary border-primary text-white shadow-lg shadow-primary/20"
                    : "bg-card border-border/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-96 group">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-12 h-14 rounded-2xl bg-card/50 border-border/50 focus:border-primary/50 transition-all text-sm shadow-sm"
            />
          </div>
        </div>
      </div>

      {/* Products grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {[...Array(8)].map((_, i) => (
            <ProductSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {filtered.map((product: any, i: number) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      ) : (
        <div className="text-center py-32 bg-muted/20 rounded-[3rem] border border-dashed border-border/50">
          <p className="text-sm font-medium text-muted-foreground">No products match your current filters.</p>
        </div>
      )}

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-40 pt-20 border-t border-border/50">
          <div className="flex items-center gap-4 mb-12">
             <div className="p-3 bg-primary/10 text-primary rounded-2xl">
               <Clock size={20} />
             </div>
             <div>
               <h2 className="text-2xl font-bold tracking-tight uppercase">Back for more?</h2>
               <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Recently Viewed</p>
             </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
            {recentlyViewed.map((p: any, i: number) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
