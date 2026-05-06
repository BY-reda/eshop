import { useParams, Link } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { useRecentlyViewed } from "@/hooks/useRecentlyViewed";
import { useCart } from "@/context/CartContext";
import { Heart, ArrowLeft, Loader2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { motion } from "framer-motion";
import ProductCard from "@/components/ProductCard";
import { useQuery } from "@tanstack/react-query";
import { fetchApi, getImageUrl } from "@/lib/api";
import { AnimatePresence } from "framer-motion";
import ReviewsSection from "@/components/ReviewsSection";

// ── Variant stock helpers ──────────────────────────────────────────────────────

interface Variant {
  id: string;
  size: string;
  color: string;
  quantity: number;
}

/** Returns the quantity for a specific size+color combo, or null if no variant system */
function getVariantQty(variants: Variant[], size: string, color: string): number | null {
  if (!variants || variants.length === 0) return null;
  const match = variants.find((v) => v.size === size && v.color === color);
  return match !== undefined ? match.quantity : 0;
}

/** Given a selected color, which sizes have qty > 0? */
function getSizesForColor(variants: Variant[], color: string): Set<string> {
  return new Set(variants.filter((v) => v.color === color && v.quantity > 0).map((v) => v.size));
}

/** Given a selected size, which colors have qty > 0? */
function getColorsForSize(variants: Variant[], size: string): Set<string> {
  return new Set(variants.filter((v) => v.size === size && v.quantity > 0).map((v) => v.color));
}

export default function ProductPage() {
  const { id } = useParams();

  const { data: productData, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const res = await fetchApi(`/products/${id}`);
      return res.product;
    },
    enabled: !!id,
  });

  const product = productData;

  const { data: productsData } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await fetchApi("/products?limit=10");
      return res.products;
    },
  });

  const { addItem, toggleWishlist, isInWishlist } = useCart();
  const { addViewedProduct } = useRecentlyViewed();
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomStyle, setZoomStyle] = useState<React.CSSProperties>({
    transformOrigin: "center center",
    transform: "scale(1)",
  });

  useEffect(() => {
    if (product) addViewedProduct(product);
  }, [product, addViewedProduct]);

  // ── Variant-aware stock logic ──────────────────────────────────────────────
  const variants: Variant[] = product?.variants ?? [];
  const hasVariantSystem = variants.length > 0;

  const sizes = useMemo(() => {
    if (hasVariantSystem) return [...new Set(variants.map((v) => v.size))].sort();
    return product?.sizes && product.sizes.length > 0 ? product.sizes : ["S", "M", "L", "XL"];
  }, [variants, hasVariantSystem, product]);

  const colors = useMemo(() => {
    if (hasVariantSystem) return [...new Set(variants.map((v) => v.color))].sort();
    return product?.colors && product.colors.length > 0 ? product.colors : ["Black", "White", "Navy"];
  }, [variants, hasVariantSystem, product]);

  const availableSizesForColor = useMemo(
    () => (hasVariantSystem && selectedColor ? getSizesForColor(variants, selectedColor) : null),
    [variants, hasVariantSystem, selectedColor]
  );

  const availableColorsForSize = useMemo(
    () => (hasVariantSystem && selectedSize ? getColorsForSize(variants, selectedSize) : null),
    [variants, hasVariantSystem, selectedSize]
  );

  const selectedQty = useMemo(
    () =>
      hasVariantSystem && selectedSize && selectedColor
        ? getVariantQty(variants, selectedSize, selectedColor)
        : null,
    [variants, hasVariantSystem, selectedSize, selectedColor]
  );

  const isComboOutOfStock = selectedQty !== null && selectedQty === 0;
  const isLowStock = selectedQty !== null && selectedQty > 0 && selectedQty <= 5;

  const isSizeUnavailable = (size: string): boolean => {
    if (!hasVariantSystem) return false;
    if (selectedColor) return !availableSizesForColor?.has(size);
    return !variants.some((v) => v.size === size && v.quantity > 0);
  };

  const isColorUnavailable = (color: string): boolean => {
    if (!hasVariantSystem) return false;
    if (selectedSize) return !availableColorsForSize?.has(color);
    return !variants.some((v) => v.color === color && v.quantity > 0);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-32 flex justify-center">
        <Loader2 className="animate-spin text-muted-foreground" size={32} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">Product not found.</p>
        <Link to="/shop" className="text-accent hover:underline mt-4 inline-block">Back to shop</Link>
      </div>
    );
  }

  const allImages = [
    product.image_url || product.image,
    ...(product.images?.map((img: any) => img.image_url) || []),
  ].filter(Boolean);

  const related = (productsData || [])
    .filter((p: any) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 4);

  const handleAddToCart = () => {
    if (!selectedSize) { toast.error("Please select a size"); return; }
    if (!selectedColor) { toast.error("Please select a color"); return; }
    if (isComboOutOfStock) { toast.error("This combination is out of stock"); return; }
    addItem(product, selectedSize, selectedColor);
    toast.success(`${product.name} added to cart`);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomStyle({ transformOrigin: `${x}% ${y}%`, transform: "scale(2.5)" });
  };

  const handleMouseLeave = () => {
    setZoomStyle({ transformOrigin: "center center", transform: "scale(1)" });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Link to="/shop" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-body text-sm mb-8">
        <ArrowLeft size={14} /> Back to Shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        {/* Image Gallery */}
        <div className="flex flex-col gap-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="relative aspect-[3/4] bg-secondary overflow-hidden shadow-sm border border-border/50 cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={activeImageIdx}
                src={getImageUrl(allImages[activeImageIdx])}
                alt={product.name}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                style={{ ...zoomStyle, transition: "transform 0.1s ease-out" }}
                className="w-full h-full object-cover"
              />
            </AnimatePresence>

            <div className="absolute top-6 left-6 flex flex-col gap-2 pointer-events-none">
              {product.isNew && (
                <span className="bg-background/90 backdrop-blur-md text-foreground text-[10px] tracking-[0.2em] uppercase px-4 py-2 font-semibold border border-border/50 shadow-sm">
                  New Arrival
                </span>
              )}
              {!product.inStock && (
                <span className="bg-rose-500/90 text-white text-[10px] tracking-[0.2em] uppercase px-4 py-2 font-semibold shadow-sm">
                  Out of Stock
                </span>
              )}
            </div>
          </motion.div>

          {allImages.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {allImages.map((img: string, idx: number) => (
                <button
                  key={idx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-square relative overflow-hidden transition-all duration-300 border-2 ${
                    activeImageIdx === idx ? "border-foreground" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={getImageUrl(img)} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex flex-col justify-center"
        >
          <p className="text-body text-xs tracking-[0.2em] uppercase text-muted-foreground mb-2">
            {product.category_name || product.category}
          </p>
          <h1 className="text-display text-3xl md:text-4xl mb-4">{product.name}</h1>
          <div className="flex items-center gap-3 mb-6">
            <span className="text-body text-xl">${product.price}</span>
            {product.originalPrice && (
              <span className="text-body text-lg text-muted-foreground line-through">${product.originalPrice}</span>
            )}
          </div>
          <p className="text-body text-muted-foreground leading-relaxed mb-8">{product.description}</p>

          {/* Size */}
          <div className="mb-6">
            <p className="text-body text-xs tracking-widest uppercase mb-3">Size</p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size: string) => {
                const unavailable = isSizeUnavailable(size);
                return (
                  <button
                    key={size}
                    onClick={() => { if (!unavailable) setSelectedSize(selectedSize === size ? "" : size); }}
                    disabled={unavailable}
                    title={unavailable ? "Not available" : undefined}
                    className={`text-body text-sm px-4 py-2 border transition-colors ${
                      unavailable
                        ? "border-border/30 text-muted-foreground/30 cursor-not-allowed line-through"
                        : selectedSize === size
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-foreground hover:border-foreground"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color */}
          <div className="mb-6">
            <p className="text-body text-xs tracking-widest uppercase mb-3">Color</p>
            <div className="flex flex-wrap gap-2">
              {colors.map((color: string) => {
                const unavailable = isColorUnavailable(color);
                return (
                  <button
                    key={color}
                    onClick={() => { if (!unavailable) setSelectedColor(selectedColor === color ? "" : color); }}
                    disabled={unavailable}
                    title={unavailable ? "Not available" : undefined}
                    className={`text-body text-sm px-4 py-2 border transition-colors ${
                      unavailable
                        ? "border-border/30 text-muted-foreground/30 cursor-not-allowed line-through"
                        : selectedColor === color
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-foreground hover:border-foreground"
                    }`}
                  >
                    {color}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stock status alerts */}
          <AnimatePresence>
            {isLowStock && (
              <motion.div
                key="low-stock"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 overflow-hidden"
              >
                <div className="flex items-center gap-2 px-3 py-2.5 bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs tracking-wider">
                  <AlertTriangle size={13} />
                  Only {selectedQty} left in stock — order soon!
                </div>
              </motion.div>
            )}
            {isComboOutOfStock && (
              <motion.div
                key="out-of-stock"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 overflow-hidden"
              >
                <div className="flex items-center gap-2 px-3 py-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs tracking-wider">
                  <AlertTriangle size={13} />
                  This size &amp; color combination is currently out of stock.
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              onClick={handleAddToCart}
              disabled={isComboOutOfStock || !product.inStock}
              className="flex-1 rounded-none py-6 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isComboOutOfStock || !product.inStock ? "Out of Stock" : "Add to Cart"}
            </Button>
            <Button
              variant="outline"
              onClick={() => toggleWishlist(product.id)}
              className="rounded-none py-6 px-4 border-border"
            >
              <Heart size={18} className={isInWishlist(product.id) ? "fill-accent text-accent" : ""} />
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-24 mb-12">
          <h2 className="text-display text-2xl mb-8">You May Also Like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {related.map((p: any, i: number) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}

      <ReviewsSection productId={product.id} />
    </div>
  );
}
