import { Link, useLocation } from "react-router-dom";
import { Package, ShoppingBag, LayoutDashboard, ArrowLeft, Settings, MessageSquare, Tags, Boxes, Home } from "lucide-react";

const sidebarLinks = [
  { label: "Dashboard", href: "/admin-panel", icon: LayoutDashboard },
  { label: "Products", href: "/admin-panel/products", icon: Package },
  { label: "Categories", href: "/admin-panel/categories", icon: Tags },
  { label: "Orders", href: "/admin-panel/orders", icon: ShoppingBag },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-background">
      {/* Premium Sidebar */}
      <aside className="w-72 bg-sidebar-background border-r border-sidebar-border flex flex-col z-20">
        <div className="p-8">
          <div className="flex items-center gap-3 group cursor-pointer">
             <div className="w-10 h-10 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
                <span className="text-white font-bold text-xl">E</span>
             </div>
             <div>
                <h1 className="text-xl font-bold tracking-tight text-sidebar-foreground">ESHOP</h1>
                <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground font-bold">Intelligence</p>
             </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {sidebarLinks.map(link => {
            const isActive = location.pathname === link.href;
            return (
              <Link
                key={link.href}
                to={link.href}
                className={`flex items-center gap-4 px-4 py-3.5 rounded-2xl text-sm font-medium transition-all group ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                    : "text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <link.icon size={18} className={isActive ? "" : "group-hover:scale-110 transition-transform"} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-6">
           <div className="bg-sidebar-accent/50 rounded-3xl p-5 border border-sidebar-border/50">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold mb-3">Support</p>
              <button className="w-full flex items-center justify-between text-sidebar-foreground hover:text-primary transition-colors group">
                 <span className="text-xs font-medium">Documentation</span>
                 <MessageSquare size={14} className="opacity-50 group-hover:opacity-100" />
              </button>
           </div>
        </div>

        <div className="p-6 border-t border-sidebar-border">
          <Link
            to="/"
            className="flex items-center gap-3 px-4 py-2 text-muted-foreground hover:text-sidebar-foreground transition-colors group"
          >
            <Home size={16} className="group-hover:-translate-x-1 transition-transform" />
            <span className="text-xs font-bold uppercase tracking-widest">Storefront</span>
          </Link>
        </div>
      </aside>

      {/* Main content area */}
      <main className="flex-1 overflow-auto relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -z-10 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -z-10 animate-pulse" style={{ animationDelay: '2s' }} />
        {children}
      </main>
    </div>
  );
}
