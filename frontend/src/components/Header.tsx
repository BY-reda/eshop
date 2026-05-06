import { Link, useLocation } from "react-router-dom";
import { ShoppingBag, Heart, Menu, X, Search, User } from "lucide-react";
import { useState, useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import { ThemeToggle } from "./ThemeToggle";

const navLinks = [
  { label: "Accueuil", href: "/" },
  { label: "Categories", href: "/shop" },
  { label: "Contact", href: "#footer" }, // Link to footer for contact info
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { totalItems, wishlist } = useCart();
  const { user } = useAuth();
  const location = useLocation();
  const { scrollY } = useScroll();

  const backgroundColor = useTransform(
    scrollY,
    [0, 50],
    ["rgba(var(--background-rgb), 0)", "rgba(var(--background-rgb), 0.95)"]
  );
  
  const backdropBlur = useTransform(
    scrollY,
    [0, 50],
    ["blur(0px)", "blur(12px)"]
  );

  const borderOpacity = useTransform(
    scrollY,
    [0, 50],
    [0, 1]
  );

  return (
    <motion.header 
      style={{ backgroundColor, backdropBlur }}
      className="sticky top-0 z-50 border-b border-border/0 transition-colors duration-300"
    >
      <motion.div style={{ borderBottomColor: `rgba(var(--border-rgb), ${borderOpacity})` }} className="border-b" />
      
      <div className="container mx-auto flex items-center justify-between h-20 px-4 md:px-8">
        {/* Mobile menu toggle */}
        <button
          className="lg:hidden p-2 text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {/* Logo */}
        <Link to="/" className="group flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
             <span className="text-white font-bold text-lg">E</span>
          </div>
          <span className="text-2xl font-bold tracking-tight text-foreground">
            ESHOP
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden lg:flex items-center gap-12">
          {navLinks.map(link => {
            const isActive = location.pathname + location.search === link.href;
            return (
              <Link
                key={link.href}
                to={link.href}
                className="relative text-[10px] tracking-[0.3em] uppercase font-bold text-muted-foreground hover:text-foreground transition-all group py-2"
              >
                {link.label}
                <motion.span 
                  className="absolute bottom-0 left-0 w-full h-[2px] bg-primary"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: isActive ? 1 : 0 }}
                  whileHover={{ scaleX: 1 }}
                  transition={{ duration: 0.3 }}
                />
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1 sm:gap-4">
          <ThemeToggle />
          
          <Link to="/shop" className="hidden sm:flex p-2 text-muted-foreground hover:text-foreground transition-all hover:scale-110">
            <Search size={18} />
          </Link>

          <Link to="/wishlist" className="relative p-2 text-muted-foreground hover:text-foreground transition-all hover:scale-110">
            <Heart size={18} />
            {wishlist.length > 0 && (
              <motion.span 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-0 right-0 bg-accent text-accent-foreground text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center"
              >
                {wishlist.length}
              </motion.span>
            )}
          </Link>

          <Link to="/cart" className="relative p-2 text-muted-foreground hover:text-foreground transition-all hover:scale-110">
            <ShoppingBag size={18} />
            {totalItems > 0 && (
              <motion.span 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-0 right-0 bg-accent text-accent-foreground text-[8px] font-bold rounded-full w-4 h-4 flex items-center justify-center"
              >
                {totalItems}
              </motion.span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="lg:hidden overflow-hidden bg-background/95 backdrop-blur-xl border-b border-border"
          >
            <div className="container mx-auto px-10 py-16 flex flex-col gap-10">
              {navLinks.map(link => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="text-4xl font-bold tracking-tighter text-muted-foreground hover:text-primary transition-all active:scale-95"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
