import { useState } from "react";
import { fetchApi } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await fetchApi("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      
      login(data.token, data.refreshToken, data.user);
      
      if (data.user.roles.includes("admin")) {
        toast.success("Welcome to ESHOP Admin");
        navigate("/admin-panel");
      } else {
        toast.error("Access denied. Admin authorization required.");
      }
    } catch (err: any) {
      toast.error(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-[120px] -z-10 animate-pulse" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px] -z-10 animate-pulse" style={{ animationDelay: '3s' }} />

      <div className="w-full max-w-md p-1">
        <div className="bg-card/40 backdrop-blur-3xl p-10 rounded-[32px] border border-border/50 shadow-2xl">
          <div className="mb-10 text-center space-y-2">
            <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-primary/20">
               <span className="text-white font-bold text-3xl">E</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-[0.2em]">ESHOP Admin Panel</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Identity</label>
              <Input 
                type="email" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 rounded-2xl bg-muted/50 border-border/50 focus:border-primary/50 transition-all text-sm px-5"
                placeholder="admin@eshop.com"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground ml-1">Secret Key</label>
              <Input 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 rounded-2xl bg-muted/50 border-border/50 focus:border-primary/50 transition-all text-sm px-5"
                placeholder="••••••••"
              />
            </div>
            <Button 
              type="submit" 
              disabled={loading}
              className="w-full h-12 rounded-2xl text-sm font-bold uppercase tracking-widest bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all active:scale-[0.98] mt-4"
            >
              {loading ? "Authenticating..." : "Authorize"}
            </Button>
          </form>
          
          <div className="mt-8 text-center">
             <p className="text-[10px] text-muted-foreground/60 uppercase tracking-widest">ESHOP Management Systems v1.0</p>
          </div>
        </div>
      </div>
    </div>
  );
}
