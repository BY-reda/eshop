export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  category: string;
  image: string;
  description: string;
  sizes: string[];
  colors: string[];
  inStock: boolean;
  featured: boolean;
  isNew: boolean;
  galleryImages?: string[];
  images?: any[]; // For backend compatibility (objects from DB)
}

export const products: Product[] = [];

export const categories = [
  { name: "Suits", slug: "suits" },
  { name: "Outerwear", slug: "outerwear" },
  { name: "Shirts", slug: "shirts" },
  { name: "Knitwear", slug: "knitwear" },
  { name: "Trousers", slug: "trousers" },
  { name: "Footwear", slug: "footwear" },
  { name: "Accessories", slug: "accessories" },
];
