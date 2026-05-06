import { useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="text-center space-y-8">
        <div className="relative">
          <h1 className="text-[12rem] font-bold tracking-tighter text-primary/10 leading-none">404</h1>
          <div className="absolute inset-0 flex items-center justify-center">
             <p className="text-2xl font-bold tracking-tight uppercase">Route Not Found</p>
          </div>
        </div>
        <p className="text-muted-foreground text-sm uppercase tracking-[0.3em] font-medium max-w-xs mx-auto leading-relaxed">
          The coordinate you requested does not exist in our digital catalog.
        </p>
        <div className="pt-8">
          <a href="/" className="px-10 py-4 bg-primary text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest shadow-xl shadow-primary/20 hover:scale-105 transition-all">
            Back to Base
          </a>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
