import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";

interface FooterLink {
  label: string;
  url: string;
}

export default function Footer() {
  const { data: settingsData } = useQuery<{ settings: Record<string, string> }>({
    queryKey: ["public-settings"],
    queryFn: () => fetchApi("/settings/public"),
  });

  const settings = settingsData?.settings || {};

  const parseLinks = (key: string, defaults: FooterLink[]) => {
    try {
      const val = settings[key];
      if (!val) return defaults;
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaults;
    } catch (e) {
      return defaults;
    }
  };

  const exploreLinks = parseLinks("footer_links_explore", [
    { label: "All Archive", url: "/shop" },
    { label: "New Arrivals", url: "/shop?filter=new" },
    { label: "The Boutique", url: "/shop?category=suits" },
    { label: "Accessories", url: "/shop?category=accessories" },
  ]);

  const maisonLinks = parseLinks("footer_links_maison", [
    { label: "Our Philosophy", url: "" },
    { label: "The Atelier", url: "" },
    { label: "Sustainability", url: "" },
  ]);

  const conciergeLinks = parseLinks("footer_links_concierge", [
    { label: "Personal Styling", url: "" },
    { label: "Shipping & Returns", url: "" },
    { label: "Size Guide", url: "" },
    { label: "Contact Us", url: "" },
  ]);

  const storeName = settings.store_name || "ESHOP";
  const privacyUrl = settings.footer_privacy_url || "#";
  const termsUrl = settings.footer_terms_url || "#";

  const renderLink = (link: FooterLink, idx: number) => {
    const isExternal = link.url.startsWith("http");
    const content = link.label;

    if (!link.url) {
      return <span key={idx} className="opacity-50 cursor-not-allowed">{content}</span>;
    }

    if (isExternal) {
      return (
        <a key={idx} href={link.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent transition-colors">
          {content}
        </a>
      );
    }

    return (
      <Link key={idx} to={link.url} className="hover:text-accent transition-colors">
        {content}
      </Link>
    );
  };

  return (
    <footer id="footer" className="bg-background border-t border-border mt-32 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      <div className="container mx-auto px-6 py-24">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-16">
          <div className="space-y-8 col-span-1 md:col-span-1">
            <div className="flex items-center gap-3">
               <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center">
                  <span className="text-white font-bold text-lg">A</span>
               </div>
               <h3 className="text-2xl font-bold tracking-tight">{storeName}</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              {settings.store_tagline || "Redefining the digital shopping experience through intelligence and radical design."}
            </p>
          </div>
          <div>
            <h4 className="text-[10px] tracking-[0.3em] uppercase mb-10 font-bold text-foreground opacity-50">Catalog</h4>
            <ul className="space-y-5 text-xs font-medium text-muted-foreground">
              {exploreLinks.map((link, i) => (
                <li key={i} className="hover:text-primary transition-colors">{renderLink(link, i)}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] tracking-[0.3em] uppercase mb-10 font-bold text-foreground opacity-50">Company</h4>
            <ul className="space-y-5 text-xs font-medium text-muted-foreground">
              {maisonLinks.map((link, i) => (
                <li key={i} className="hover:text-primary transition-colors">{renderLink(link, i)}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] tracking-[0.3em] uppercase mb-10 font-bold text-foreground opacity-50">Intelligence</h4>
            <ul className="space-y-5 text-xs font-medium text-muted-foreground">
              {conciergeLinks.map((link, i) => (
                <li key={i} className="hover:text-primary transition-colors">{renderLink(link, i)}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-border/50 mt-24 pt-12 flex flex-col md:flex-row justify-between items-center gap-6">
          <p className="text-[10px] font-medium text-muted-foreground/60">
            © {new Date().getFullYear()} {storeName} Systems. All rights reserved.
          </p>
          <div className="flex gap-10">
            <Link to={privacyUrl} className="text-[10px] font-medium text-muted-foreground/60 hover:text-primary transition-colors">Privacy Policy</Link>
            <Link to={termsUrl} className="text-[10px] font-medium text-muted-foreground/60 hover:text-primary transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
