import { DollarSign, ShoppingBag, TrendingUp, Loader2, AlertTriangle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => fetchApi('/orders/admin/stats')
  });

  const WARN_THRESHOLD = 5;

  if (isLoading) {
    return (
      <div className="p-8 h-[80vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  const statCards = [
    { label: "Revenue", value: `$${stats?.totalRevenue?.toLocaleString() || 0}`, icon: DollarSign, trend: "+12.5%", color: "text-primary" },
    { label: "Orders", value: stats?.totalOrders || 0, icon: TrendingUp, trend: "+5.2%", color: "text-primary" },
    { label: "Active", value: stats?.activeOrders || 0, icon: ShoppingBag, trend: "Stable", color: "text-amber-500" },
    { label: "Out of Stock", value: stats?.outOfStock || 0, icon: AlertTriangle, trend: "-2", color: "text-rose-500" },
  ];

  const ins        = stats?.inStockCount  ?? 0;
  const total      = stats?.totalProducts ?? 0;
  const healthPct = total > 0 ? Math.round((ins / total) * 100) : 100;

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">ESHOP Admin</h1>
          <p className="text-muted-foreground text-sm">Real-time performance and analytics.</p>
        </div>
        <div className="flex gap-2">
           <div className="px-4 py-2 bg-primary/10 border border-primary/20 rounded-full flex items-center gap-2">
               <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
               <span className="text-[10px] font-bold uppercase tracking-widest text-primary">Live Session</span>
           </div>
        </div>
      </div>

      {/* Modern Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map(stat => (
          <div key={stat.label} className="relative group bg-card border border-border/50 p-6 rounded-2xl overflow-hidden transition-all hover:shadow-2xl hover:shadow-primary/5 hover:border-primary/20">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <stat.icon size={64} className={stat.color} />
            </div>
            <div className="flex items-center justify-between mb-4">
              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
                <stat.icon size={20} />
              </div>
              <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-lg">{stat.trend}</span>
            </div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-semibold">{stat.label}</p>
            <p className="text-3xl font-bold mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Revenue Chart with enhanced styling */}
        <div className="lg:col-span-2 bg-card border border-border/50 p-8 rounded-3xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/0 via-primary/40 to-primary/0" />
          <div className="flex items-center justify-between mb-10">
            <div className="space-y-1">
              <h3 className="text-xl font-bold">Revenue Growth</h3>
              <p className="text-xs text-muted-foreground">Sales volume over the last 7 days</p>
            </div>
            <select className="bg-muted/50 border-none rounded-xl text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 outline-none">
              <option>Last 7 Days</option>
              <option>Last 30 Days</option>
            </select>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.weeklySales || []}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#888' }} dy={15} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#888' }} tickFormatter={(val) => `$${val}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '16px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  itemStyle={{ color: 'hsl(var(--primary))', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Enhanced Stock Insight */}
        <div className="bg-card border border-border/50 p-8 rounded-3xl flex flex-col gap-8 relative overflow-hidden">
          <div className="absolute bottom-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mb-16 -mr-16" />
          
          <div>
            <h3 className="text-xl font-bold">Inventory Health</h3>
            <p className="text-xs text-muted-foreground mt-1">Live status of your stock ecosystem</p>
          </div>

          <div className="relative h-40 w-40 mx-auto">
             <svg className="w-full h-full transform -rotate-90">
                <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-muted/30" />
                <circle cx="80" cy="80" r="70" stroke="currentColor" strokeWidth="12" fill="transparent" 
                        strokeDasharray={440} 
                        strokeDashoffset={440 - (440 * healthPct) / 100} 
                        className="text-primary transition-all duration-1000 ease-out" 
                        strokeLinecap="round" />
             </svg>
             <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold">{healthPct}%</span>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Health</span>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div className="p-4 bg-muted/30 rounded-2xl">
                <p className="text-2xl font-bold">{stats?.totalUnits || 0}</p>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Total Units</p>
             </div>
             <div className="p-4 bg-muted/30 rounded-2xl">
                <p className="text-2xl font-bold text-rose-500">{stats?.zeroStockVariants || 0}</p>
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Out of Stock</p>
             </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-border/50">
             <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-muted-foreground">Restocking Priority</p>
             <div className="space-y-3">
                {stats?.lowStockProducts?.slice(0, 3).map((p: any) => (
                  <div key={p.name} className="flex items-center justify-between">
                    <span className="text-xs font-medium truncate max-w-[140px]">{p.name}</span>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${p.qty === 0 ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {p.qty} LEFT
                    </span>
                  </div>
                ))}
                {!stats?.lowStockProducts?.length && <p className="text-xs italic text-muted-foreground">All systems clear.</p>}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
