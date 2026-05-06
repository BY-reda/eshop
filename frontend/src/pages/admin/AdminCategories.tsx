import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi, API_BASE_URL, getImageUrl } from "@/lib/api";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, Loader2, Upload, ImageIcon } from "lucide-react";
import { toast } from "sonner";

interface Category {
  id: string;
  name: string;
  slug: string;
  subtitle?: string | null;
  image_url?: string | null;
  is_featured: boolean;
  created_at: string;
}

export default function AdminCategories() {
  const [editCategory, setEditCategory] = useState<Category | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const res = await fetchApi('/categories');
      return res.categories as Category[];
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetchApi(`/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      // Invalidate categories and products locally
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['featured-categories'] });
      toast.success("Category deleted");
    },
    onError: (err: any) => toast.error(err.message)
  });

  const saveMutation = useMutation({
    mutationFn: (category: any) => {
      const payload = {
        name: category.name,
        subtitle: category.subtitle || null,
        imageUrl: category.image || null,
        isFeatured: category.isFeatured,
      };
      
      if (editCategory) {
        return fetchApi(`/categories/${editCategory.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
      }
      return fetchApi('/categories', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['featured-categories'] });
      toast.success(editCategory ? "Category updated" : "Category created");
      setDialogOpen(false);
      setEditCategory(null);
    },
    onError: (err: any) => toast.error(err.message)
  });

  const handleDelete = (id: string) => deleteMutation.mutate(id);
  const handleSave = (category: any) => saveMutation.mutate(category);
  
  const categoriesList = data || [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-display text-3xl">Categories Manager</h1>
          <p className="text-muted-foreground text-sm font-light mt-1">Manage storefront chapters and groupings.</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditCategory(null); }}>
          <DialogTrigger asChild>
            <Button className="rounded-none text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90">
              <Plus size={14} className="mr-2" /> Add Category
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-display">{editCategory ? "Edit Category" : "New Category"}</DialogTitle>
            </DialogHeader>
            <CategoryForm category={editCategory} onSave={handleSave} />
          </DialogContent>
        </Dialog>
      </div>

      <div className="overflow-x-auto bg-card border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-body text-xs tracking-widest uppercase">Image</TableHead>
              <TableHead className="text-body text-xs tracking-widest uppercase">Name</TableHead>
              <TableHead className="text-body text-xs tracking-widest uppercase">Subtitle</TableHead>
              <TableHead className="text-body text-xs tracking-widest uppercase">Featured</TableHead>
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
            ) : categoriesList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">
                   No categories found.
                </TableCell>
              </TableRow>
            ) : categoriesList.map(category => (
              <TableRow key={category.id}>
                <TableCell>
                  {category.image_url ? (
                     <div className="w-10 h-10 border border-input overflow-hidden">
                       <img src={getImageUrl(category.image_url)} alt={category.name} className="w-full h-full object-cover" />
                     </div>
                  ) : (
                     <div className="w-10 h-10 border border-input bg-muted flex items-center justify-center">
                       <ImageIcon size={14} className="text-muted-foreground/50" />
                     </div>
                  )}
                </TableCell>
                <TableCell className="font-medium">{category.name}</TableCell>
                <TableCell className="text-muted-foreground">{category.subtitle || '—'}</TableCell>
                <TableCell>
                  <span className={`text-xs px-2 py-1 ${category.is_featured ? "bg-accent/10 text-accent font-semibold tracking-widest uppercase" : "text-muted-foreground"}`}>
                    {category.is_featured ? "Featured" : "No"}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { setEditCategory(category); setDialogOpen(true); }} className="p-2 text-muted-foreground hover:text-foreground transition-colors">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => handleDelete(category.id)} className="p-2 text-muted-foreground hover:text-destructive transition-colors">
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

function CategoryForm({ category, onSave }: { category: Category | null; onSave: (c: any) => void }) {
  const [form, setForm] = useState<any>(
    category ? {
      name: category.name,
      subtitle: category.subtitle || "",
      image: category.image_url || "",
      isFeatured: category.is_featured
    } : { name: "", subtitle: "", image: "", isFeatured: false }
  );
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    setUploading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (data.url) {
        setForm((f: any) => ({ ...f, image: data.url }));
        toast.success("Image uploaded");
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
    if (!form.name) { toast.error("Name is required"); return; }
    onSave(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 mt-4">
      <div className="space-y-4">
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Category Name</label>
          <Input value={form.name || ""} onChange={e => setForm((f: any) => ({ ...f, name: e.target.value }))} className="rounded-none h-9 text-sm" placeholder="e.g. Outerwear" />
        </div>
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Subtitle (For Homepage)</label>
          <Input value={form.subtitle || ""} onChange={e => setForm((f: any) => ({ ...f, subtitle: e.target.value }))} className="rounded-none h-9 text-sm" placeholder="e.g. Impeccable Precision" />
        </div>
        
        <div>
          <label className="text-body text-[10px] tracking-widest uppercase text-muted-foreground mb-1 block">Cover Image</label>
          <div className="flex gap-2">
            {form.image && (
              <div className="w-14 h-14 border border-input bg-secondary overflow-hidden flex-shrink-0">
                <img src={getImageUrl(form.image)} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="relative flex-1">
              <Input 
                value={form.image || ""} 
                onChange={e => setForm((f: any) => ({ ...f, image: e.target.value }))} 
                className="rounded-none h-9 text-sm pr-8" 
                placeholder="URL or Upload" 
              />
              <ImageIcon size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            </div>
            <div className="relative">
              <input type="file" id="category-image-upload" className="hidden" accept="image/*" onChange={handleFileUpload} disabled={uploading} />
              <label htmlFor="category-image-upload" className={`flex items-center justify-center w-9 h-9 border border-input cursor-pointer hover:bg-muted transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              </label>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">Recommended size: 800x1200px (Portrait)</p>
        </div>
      </div>

      <div className="flex items-center p-4 border border-border bg-muted/20">
        <Switch checked={form.isFeatured ?? false} onCheckedChange={v => setForm((f: any) => ({ ...f, isFeatured: v }))} id="featured-cat" />
        <div className="ml-4">
            <label htmlFor="featured-cat" className="text-sm font-semibold tracking-wide cursor-pointer block">Feature on Homepage</label>
            <p className="text-xs text-muted-foreground mt-1 cursor-pointer">This category will appear in the Curated Chapters section.</p>
        </div>
      </div>

      <Button type="submit" className="w-full rounded-none py-6 text-xs tracking-[0.2em] uppercase bg-foreground text-background hover:bg-foreground/90 mt-2">
        {category ? "Update Category" : "Save Category"}
      </Button>
    </form>
  );
}
