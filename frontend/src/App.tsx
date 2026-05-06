import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeProvider";

import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/context/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdminLayout from "@/components/AdminLayout";
import PageTransition from "@/components/PageTransition";
import { AnimatePresence } from "framer-motion";

// Lazy Pages
const Index = lazy(() => import("./pages/Index"));
const ShopPage = lazy(() => import("./pages/ShopPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const WishlistPage = lazy(() => import("./pages/WishlistPage"));
const CheckoutPage = lazy(() => import("./pages/CheckoutPage"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminCategories = lazy(() => import("./pages/admin/AdminCategories"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

// Elegant Loader
const Loading = () => (
  <div className="flex h-screen w-full items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="h-12 w-12 animate-spin rounded-full border-t-2 border-accent" />
      <span className="text-[10px] tracking-[0.3em] uppercase text-muted-foreground animate-pulse">ESHOP</span>
    </div>
  </div>
);

// Auth Guard for Admin routes
function RequireAdmin({ children }: { children: JSX.Element }) {
  const { user, isLoading, isAdmin } = useAuth();
  const location = useLocation();

  if (isLoading) return <Loading />;
  if (!user || !isAdmin) return <Navigate to="/admin-panel/login" state={{ from: location }} replace />;

  return children;
}

const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Storefront */}
        <Route path="/" element={<div className="flex flex-col min-h-screen"><Header /><main className="flex-1"><PageTransition><Index /></PageTransition></main><Footer /></div>} />
        <Route path="/shop" element={<div className="flex flex-col min-h-screen"><Header /><main className="flex-1"><PageTransition><ShopPage /></PageTransition></main><Footer /></div>} />
        <Route path="/product/:id" element={<div className="flex flex-col min-h-screen"><Header /><main className="flex-1"><PageTransition><ProductPage /></PageTransition></main><Footer /></div>} />
        <Route path="/cart" element={<div className="flex flex-col min-h-screen"><Header /><main className="flex-1"><PageTransition><CartPage /></PageTransition></main><Footer /></div>} />
        <Route path="/checkout" element={<div className="flex flex-col min-h-screen"><Header /><main className="flex-1"><PageTransition><CheckoutPage /></PageTransition></main><Footer /></div>} />
        <Route path="/wishlist" element={<div className="flex flex-col min-h-screen"><Header /><main className="flex-1"><PageTransition><WishlistPage /></PageTransition></main><Footer /></div>} />

        {/* Admin — separate layout */}
        <Route path="/admin-panel/login" element={<PageTransition><AdminLogin /></PageTransition>} />
        <Route path="/admin-panel" element={<RequireAdmin><AdminLayout><PageTransition><AdminDashboard /></PageTransition></AdminLayout></RequireAdmin>} />
        <Route path="/admin-panel/products" element={<RequireAdmin><AdminLayout><PageTransition><AdminProducts /></PageTransition></AdminLayout></RequireAdmin>} />
        <Route path="/admin-panel/categories" element={<RequireAdmin><AdminLayout><PageTransition><AdminCategories /></PageTransition></AdminLayout></RequireAdmin>} />
        <Route path="/admin-panel/orders" element={<RequireAdmin><AdminLayout><PageTransition><AdminOrders /></PageTransition></AdminLayout></RequireAdmin>} />

        {/* Legacy redirects */}
        <Route path="/bencler-portal" element={<Navigate to="/admin-panel" replace />} />
        <Route path="/bencler-portal/login" element={<Navigate to="/admin-panel/login" replace />} />
        <Route path="/bencler-portal/products" element={<Navigate to="/admin-panel/products" replace />} />
        <Route path="/bencler-portal/categories" element={<Navigate to="/admin-panel/categories" replace />} />
        <Route path="/bencler-portal/orders" element={<Navigate to="/admin-panel/orders" replace />} />


        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider defaultTheme="system" storageKey="ESHOP-theme">
      <AuthProvider>
        <TooltipProvider>
          <CartProvider>
            <BrowserRouter>
              <Suspense fallback={<Loading />}>
                <AnimatedRoutes />
              </Suspense>
            </BrowserRouter>
            <Toaster />
            <Sonner />
          </CartProvider>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
