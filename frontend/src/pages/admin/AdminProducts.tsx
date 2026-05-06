import { useState } from "react";
import { type Product } from "@/data/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi, API_BASE_URL, getImageUrl } from "@/lib/api";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, Loader2, Upload, ImageIcon, Boxes } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export default function AdminProducts() {
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Fetch products from backend
  const { data, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const res = await fetchApi('/products?limit=100');
      return res.products as Product[];
    }
  });
  
  // Fetch categories from backend for the form dropdown
  const { data: categoriesResponse } = useQuery({
     queryKey: ['categories'],
     queryFn: async () => fetchApi('/categories')
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetchApi(`/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast.success("Product deleted");
    },
    onError: (err: any) => toast.error(err.message)
  });

  const saveMutation = useMutation({
    mutationFn: (product: any) => {
      // Find category ID based on name for backend validation
      const cat = categoriesResponse?.categories.find((c: any) => c.name === product.category);
      const payload = {
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || null,
        description: product.description,
        image: product.image,
        sizes: Array.isArray(product.sizes) 
          ? product.sizes 
          : typeof product.sizes === 'string' 
            ? product.sizes.split(',').map((s: string) => s.trim()).filter(Boolean)
            : [],
        colors: Array.isArray(product.colors)
          ? product.colors
          : typeof product.colors === 'string'
            ? product.colors.split(',').map((c: string) => c.trim()).filter(Boolean)
            : [],
        inStock: product.inStock,
        featured: product.featured,
        isNew: product.isNew,
        categoryId: cat ? cat.id : null,
        images: product.galleryImages || []
      };
      
      if (editProduct) {
        return fetchApi(`/products/${editProduct.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
      }
      return fetchApi('/products', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      toast.success(editProduct ? "Product updated" : "Product created");
      setDialogOpen(false);
      setEditProduct(null);
    },
    onError: (err: any) => toast.error(err.message)
  });

  const handleDelete = (id: string) => deleteMutation.mutate(id);
  const handleSave = (product: Product) => saveMutation.mutate(product);
  
  const productsList = data || [];


  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-display text-3xl">Products</h1>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditProduct(null); }}>
          <DialogTrigger asChild>
            <Button className="rounded-none text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90">
              <Plus size={14} className="mr-2" /> Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-display">{editProduct ? "Edit Product" : "New Product"}</DialogTitle>
            </DialogHeader>
            <ProductForm product={editProduct} onSave={handleSave} categories={categoriesResponse?.categories || []} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="overflow-x-auto bg-card border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-body text-xs tracking-widest uppercase">Product</TableHead>
              <TableHead className="text-body text-xs tracking-widest uppercase">Category</TableHead>
              <TableHead className="text-body text-xs tracking-widest uppercase">Price</TableHead>
              <TableHead className="text-body text-xs tracking-widest uppercase">Stock</TableHead>
              <TableHead className="text-body text-xs tracking-widest uppercase text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-6">
                   <Loader2 className="animate-spin mx-auto text-muted-foreground" size={24} />
                </TableCell>
              </TableRow>
            ) : productsList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                   No products found.
                </TableCell>
              </TableRow>
            ) : productsList.map(product => (
              <TableRow key={product.id}>
                <TableCell className="font-medium">{product.name}</TableCell>
                <TableCell className="text-muted-foreground">{product.category}</TableCell>
                <TableCell>${product.price}</TableCell>
                <TableCell>
                  <span className={`text-xs px-2 py-1 ${product.inStock ? "bg-accent/10 text-accent" : "bg-destructive/10 text-destructive"}`}>
                    {product.inStock ? "In Stock" : "Out of Stock"}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => navigate(`/admin-panel/stock?product=${product.id}`)}
                      className="p-2 text-muted-foreground hover:text-blue-500 transition-colors"
                      title="Manage Stock"
                    >
                      <Boxes size={14} />
                    </button>
                    <button onClick={() => { setEditProduct(product); setDialogOpen(true); }} className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => handleDelete(product.id)} className="p-2 text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function ProductForm({ product, onSave, categories = [] }: { product: Product | null; onSave: (p: Product) => void, categories: any[] }) {
  const [form, setForm] = useState<Partial<Product>>(
    product ? {
      ...product,
      category: product.category || "", // Use standardized category key from backend
      galleryImages: product.images?.map((img: any) => img.image_url) || []
    } : { name: "", price: 0, originalPrice: undefined, category: categories.length ? categories[0].name : "", image: "", description: "", sizes: [], colors: [], inStock: true, featured: false, isNew: true, galleryImages: [] }
  );
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isMain: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    setUploading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
        // No Content-Type header here, browser sets it for FormData
      });
      const data = await response.json();
      if (data.url) {
        if (isMain) {
          setForm(f => ({ ...f, image: data.url }));
          toast.success("Main image uploaded");
        } else {
          setForm(f => ({ ...f, galleryImages: [...(f.galleryImages || []), data.url] }));
          toast.success("Gallery image added");
        }
      } else {
        throw new Error(data.error || "Upload failed");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.price) { toast.error("Name and price required"); return; }
    onSave(form as Product);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Name</label>
          <Input value={form.name || ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="rounded-none h-9 text-sm" />
        </div>
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Price ($)</label>
          <Input type="number" value={form.price || ""} onChange={e => setForm(f => ({ ...f, price: Number(e.target.value) }))} className="rounded-none h-9 text-sm" />
        </div>
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Original Price ($)</label>
          <Input type="number" value={form.originalPrice || ""} onChange={e => setForm(f => ({ ...f, originalPrice: Number(e.target.value) }))} className="rounded-none h-9 text-sm" placeholder="Optional" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Category</label>
          <select value={form.category || ""} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full border border-input bg-background px-3 py-1.5 text-sm rounded-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            {categories.map(c => <option key={c.slug} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Main Image</label>
          <div className="flex gap-2">
            {form.image && (
              <div className="w-14 h-14 border border-input bg-secondary overflow-hidden flex-shrink-0">
                <img src={getImageUrl(form.image)} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="relative flex-1">
              <Input 
                value={form.image || ""} 
                onChange={e => setForm(f => ({ ...f, image: e.target.value }))} 
                className="rounded-none h-9 text-sm pr-8" 
                placeholder="URL or Upload" 
              />
              <ImageIcon size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
            <div className="relative">
              <input type="file" id="main-image-upload" className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, true)} disabled={uploading} />
              <label htmlFor="main-image-upload" className={`flex items-center justify-center w-9 h-9 border border-input cursor-pointer hover:bg-muted transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              </label>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-2 block">Gallery Images</label>
        <div className="space-y-2 mb-3">
          {form.galleryImages?.map((url: string, idx: number) => (
            <div key={idx} className="flex gap-2 items-center p-2 border border-border bg-background">
              <div className="w-10 h-10 flex-shrink-0 bg-secondary overflow-hidden border border-input">
                {url ? <img src={getImageUrl(url)} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground text-[8px] uppercase">No Image</div>}
              </div>
              <Input 
                value={url}
                onChange={e => {
                  const newImages = [...(form.galleryImages || [])];
                  newImages[idx] = e.target.value;
                  setForm(f => ({ ...f, galleryImages: newImages }));
                }}
                className="flex-1 rounded-none h-9 text-sm font-mono" 
                placeholder="Image URL"
              />
              <button 
                type="button"
                onClick={() => setForm(f => ({ ...f, galleryImages: f.galleryImages?.filter((_, i) => i !== idx) }))}
                className="w-9 h-9 flex items-center justify-center border border-transparent hover:border-destructive hover:text-destructive hover:bg-destructive/10 transition-all"
                title="Remove image"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
            <button 
                type="button" 
                onClick={() => setForm(f => ({ ...f, galleryImages: [...(f.galleryImages || []), ""] }))}
                className="flex items-center justify-center flex-1 h-9 border border-input hover:bg-muted transition-colors text-[10px] uppercase tracking-widest"
            >
                <Plus size={14} className="mr-2" /> Add URL
            </button>
            <div className="relative flex-1 cursor-pointer">
                <input type="file" id="gallery-upload" className="hidden" accept="image/*" multiple onChange={(e) => handleFileUpload(e, false)} disabled={uploading} />
                <label htmlFor="gallery-upload" className={`flex items-center justify-center h-full border border-input hover:bg-muted text-[10px] uppercase tracking-widest transition-colors cursor-pointer w-full ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                   {uploading ? <Loader2 size={14} className="animate-spin" /> : <><Upload size={14} className="mr-2" /> Upload</>}
                </label>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Sizes (Comma separated)</label>
          <Input 
            value={Array.isArray(form.sizes) ? form.sizes.join(", ") : form.sizes || ""} 
            onChange={e => setForm(f => ({ ...f, sizes: e.target.value as any }))} 
            className="rounded-none h-9 text-sm" 
            placeholder="S, M, L, XL"
          />
        </div>
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Colors (Comma separated)</label>
          <Input 
            value={Array.isArray(form.colors) ? form.colors.join(", ") : form.colors || ""} 
            onChange={e => setForm(f => ({ ...f, colors: e.target.value as any }))} 
            className="rounded-none h-9 text-sm" 
            placeholder="Black, White, Navy"
          />
        </div>
      </div>

      <div>
        <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Description</label>
        <Textarea value={form.description || ""} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="rounded-none min-h-[80px] text-sm" rows={3} />
      </div>

      <div className="flex items-center justify-between p-3 border border-border bg-muted/20">
        <div className="flex items-center gap-2">
          <Switch checked={form.inStock ?? true} onCheckedChange={v => setForm(f => ({ ...f, inStock: v }))} id="in-stock" />
          <label htmlFor="in-stock" className="text-body text-[10px] tracking-widest uppercase cursor-pointer">In Stock</label>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={form.featured ?? false} onCheckedChange={v => setForm(f => ({ ...f, featured: v }))} id="featured" />
          <label htmlFor="featured" className="text-body text-[10px] tracking-widest uppercase cursor-pointer">Featured</label>
        </div>
        <div className="flex items-center gap-2">
          <Switch checked={form.isNew ?? true} onCheckedChange={v => setForm(f => ({ ...f, isNew: v }))} id="is-new" />
          <label htmlFor="is-new" className="text-body text-[10px] tracking-widest uppercase cursor-pointer">New</label>
        </div>
      </div>

      <Button type="submit" className="w-full rounded-none py-6 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90 mt-2">
        {product ? "Update Product" : "Create Product"}
      </Button>
    </form>
  );
}
