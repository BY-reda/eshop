import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { ArrowRight, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard from "@/components/ProductCard";
import heroMain from "@/assets/hero-main.jpg";
import { useQuery } from "@tanstack/react-query";
import { fetchApi, getImageUrl } from "@/lib/api";

export default function HomePage() {
  const { data: categoriesData } = useQuery({
    queryKey: ['featured-categories'],
    queryFn: async () => {
       const res = await fetchApi('/categories?featured=true');
       return res.categories;
    }
  });

  const { data: popularData } = useQuery({
    queryKey: ['popular-products'],
    queryFn: async () => {
       const res = await fetchApi('/products?featured=true&limit=4');
       return res.products;
    }
  });

  const { data: newData } = useQuery({
    queryKey: ['new-products'],
    queryFn: async () => {
       const res = await fetchApi('/products?new=true&limit=4');
       return res.products;
    }
  });

  const featuredCategories = categoriesData || [];
  const popularProducts = popularData || [];
  const newArrivals = newData || [];

  return (
    <div className="bg-background selection:bg-primary/30">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center bg-[#05050a] overflow-hidden">
        <div className="absolute inset-0 z-0">
           <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[150px]" />
           <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[150px]" />
        </div>

        <div className="container mx-auto px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <span className="text-[10px] tracking-[0.5em] uppercase text-primary font-bold mb-6 block">
              Premium E-commerce
            </span>
            <h1 className="text-6xl md:text-8xl font-bold text-white mb-10 leading-[1.1] tracking-tighter">
              ESHOP <br /> Exclusive.
            </h1>
            <p className="text-white/60 text-lg mb-12 max-w-lg">Discover the latest trends in modern fashion and lifestyle, curated just for you.</p>
            <div className="flex gap-6">
              <Link to="/shop">
                <Button className="h-14 px-10 bg-primary text-white hover:bg-primary/90 rounded-2xl text-xs tracking-widest uppercase font-bold shadow-xl shadow-primary/20 transition-all active:scale-95">
                  Start Shopping
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Categories Selection */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Shop by Category</h2>
            <Link to="/shop" className="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors">
              Browse All
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredCategories.map((cat: any, i: number) => (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Link to={`/shop?category=${cat.slug}`} className="group block space-y-4">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-card border border-border/50">
                    <img 
                      src={getImageUrl(cat.image_url)} 
                      alt={cat.name} 
                      className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105" 
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                       <span className="px-6 py-2 bg-white text-black text-[10px] font-bold uppercase tracking-widest rounded-full">Explore</span>
                    </div>
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-widest text-center">{cat.name}</h3>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Most Sold (Best Sellers) */}
      <section className="py-24 bg-muted/20">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-4xl font-bold tracking-tighter mb-4">Best Sellers</h2>
            <p className="text-muted-foreground text-sm uppercase tracking-[0.2em] font-medium">Our most popular pieces of the season.</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {popularProducts.map((p: any, i: number) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between mb-16">
            <h2 className="text-4xl font-bold tracking-tighter">New Arrivals</h2>
            <Link to="/shop?filter=new" className="group flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-primary">
              See What's New
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {newArrivals.map((p: any, i: number) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Promo Banner */}
      <section className="py-20">
        <div className="container mx-auto px-6">
           <div className="relative bg-primary rounded-[3rem] p-12 md:p-20 overflow-hidden flex flex-col md:flex-row items-center justify-between gap-10">
              <div className="absolute top-0 right-0 w-1/2 h-full bg-white/5 skew-x-12 transform translate-x-20" />
              <div className="relative z-10 space-y-6 max-w-xl text-center md:text-left">
                 <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight">Join the ESHOP Community</h2>
                 <p className="text-white/80">Get 10% off your first order and stay updated with our latest drops and exclusive offers.</p>
              </div>
              <div className="relative z-10 flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                 <input 
                   type="email" 
                   placeholder="Your email address" 
                   className="h-14 px-8 rounded-2xl bg-white text-black w-full md:w-80 outline-none"
                 />
                 <Button className="h-14 px-10 bg-black text-white hover:bg-black/90 rounded-2xl font-bold uppercase tracking-widest text-xs">
                   Subscribe
                 </Button>
              </div>
           </div>
        </div>
      </section>
    </div>
  );
}
