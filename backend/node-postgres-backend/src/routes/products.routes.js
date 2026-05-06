import { Router } from "express";
import { z } from "zod";
import { query, withTransaction } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

const productSchema = z.object({
  name: z.string().trim().min(1).max(200),
  price: z.coerce.number().positive(),
  originalPrice: z.coerce.number().positive().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  image: z.string().optional().nullable(),
  description: z.string().trim().optional().nullable(),
  sizes: z.array(z.string().trim().min(1)).optional(),
  colors: z.array(z.string().trim().min(1)).optional(),
  inStock: z.boolean().optional(),
  featured: z.boolean().optional(),
  isNew: z.boolean().optional(),
  images: z.array(z.string()).optional()
});

router.get("/", async (req, res, next) => {
  try {
    const { category, featured, search, new: isNew, ids } = req.query;

    // Pagination
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const offset = Math.max(parseInt(req.query.offset) || 0, 0);

    const clauses = [];
    const params = [];

    if (ids) {
      const idsArray = String(ids).split(',').filter(id => id.trim());
      if (idsArray.length) {
        params.push(idsArray);
        clauses.push(`p.id = ANY($${params.length}::uuid[])`);
      }
    }

    if (category) {
      params.push(category);
      clauses.push(`c.slug = $${params.length}`);
    }

    if (featured === "true") {
      clauses.push(`p.featured = true`);
    }

    if (isNew === "true") {
      clauses.push(`p.is_new = true`);
    }

    if (search) {
      const safeSearch = String(search).slice(0, 200);
      params.push(`%${safeSearch}%`);
      clauses.push(`(p.name ilike $${params.length} or coalesce(p.description, '') ilike $${params.length} or c.name ilike $${params.length})`);
    }

    const where = clauses.length ? `where ${clauses.join(" and ")}` : "";

    // Get total count for pagination metadata
    const countResult = await query(
      `select count(*) from products p left join categories c on c.id = p.category_id ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    params.push(limit, offset);
    const result = await query(
      `select
         p.id,
         p.name,
         p.price,
         p.original_price as "originalPrice",
         p.description,
         p.image_url as image,
         p.sizes,
         p.colors,
         p.in_stock as "inStock",
         p.featured,
         p.is_new as "isNew",
         p.created_at,
         p.updated_at,
         c.id as category_id,
         c.name as category,
         c.slug as category_slug,
         (
           select coalesce(json_agg(img order by img.sort_order), '[]')
           from product_images img
           where img.product_id = p.id
         ) as images
       from products p
       left join categories c on c.id = p.category_id
       ${where}
       order by p.created_at desc
       limit $${params.length - 1} offset $${params.length}`,
      params
    );

    res.json({
      products: result.rows,
      pagination: { total, limit, offset, hasMore: offset + limit < total },
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const productResult = await query(
      `select
         p.id,
         p.name,
         p.price,
         p.original_price as "originalPrice",
         p.description,
         p.image_url as image,
         p.sizes,
         p.colors,
         p.in_stock as "inStock",
         p.featured,
         p.is_new as "isNew",
         p.created_at,
         p.updated_at,
         c.id as category_id,
         c.name as category,
         c.slug as category_slug
       from products p
       left join categories c on c.id = p.category_id
       where p.id = $1`,
      [req.params.id]
    );

    if (!productResult.rowCount) {
      return res.status(404).json({ error: "Product not found" });
    }

    const imagesResult = await query(
      `select id, image_url, sort_order from product_images where product_id = $1 order by sort_order asc, created_at asc`,
      [req.params.id]
    );

    // Include stock variants so the product page can show unavailable combos
    const variantsResult = await query(
      `select id, size, color, quantity from product_variants where product_id = $1 order by size asc, color asc`,
      [req.params.id]
    );

    res.json({ product: { ...productResult.rows[0], images: imagesResult.rows, variants: variantsResult.rows } });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const data = productSchema.parse(req.body);
    
    const product = await withTransaction(async (client) => {
      // 1. Insert product
      const productResult = await client.query(
        `insert into products (
           name, price, original_price, category_id, image_url, description, sizes, colors, in_stock, featured, is_new
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         returning *, original_price as "originalPrice", in_stock as "inStock", is_new as "isNew", image_url as image`,
        [
          data.name,
          data.price,
          data.originalPrice ?? null,
          data.categoryId ?? null,
          data.image ?? null,
          data.description ?? null,
          data.sizes ?? [],
          data.colors ?? [],
          data.inStock ?? true,
          data.featured ?? false,
          data.isNew ?? false,
        ]
      );

      const newProduct = productResult.rows[0];

      // 2. Insert gallery images
      if (data.images && data.images.length > 0) {
        for (let i = 0; i < data.images.length; i++) {
          await client.query(
            `insert into product_images (product_id, image_url, sort_order) values ($1, $2, $3)`,
            [newProduct.id, data.images[i], i]
          );
        }
      }

      return { ...newProduct, images: data.images || [] };
    });

    res.status(201).json({ product });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const data = productSchema.partial().parse(req.body);
    
    const product = await withTransaction(async (client) => {
      // 1. Get current product state
      const current = await client.query(`select * from products where id = $1`, [req.params.id]);
      if (!current.rowCount) {
        throw new Error("Product not found");
      }
      const row = current.rows[0];

      // 2. Update product
      const productResult = await client.query(
        `update products set
           name = $1,
           price = $2,
           original_price = $3,
           category_id = $4,
           image_url = $5,
           description = $6,
           sizes = $7,
           colors = $8,
           in_stock = $9,
           featured = $10,
           is_new = $11
         where id = $12
         returning *, original_price as "originalPrice", in_stock as "inStock", is_new as "isNew", image_url as image`,
        [
          data.name ?? row.name,
          data.price ?? Number(row.price),
          data.originalPrice === undefined ? row.original_price : data.originalPrice,
          data.categoryId === undefined ? row.category_id : data.categoryId,
          data.image === undefined ? row.image_url : data.image,
          data.description === undefined ? row.description : data.description,
          data.sizes ?? row.sizes,
          data.colors ?? row.colors,
          data.inStock ?? row.in_stock,
          data.featured ?? row.featured,
          data.isNew ?? row.is_new,
          req.params.id,
        ]
      );

      const updatedProduct = productResult.rows[0];

      // 3. Sync gallery images if provided
      if (data.images !== undefined) {
        await client.query(`delete from product_images where product_id = $1`, [req.params.id]);
        if (data.images && data.images.length > 0) {
          for (let i = 0; i < data.images.length; i++) {
            await client.query(
              `insert into product_images (product_id, image_url, sort_order) values ($1, $2, $3)`,
              [req.params.id, data.images[i], i]
            );
          }
        }
      }

      // Get updated images list if they weren't part of the update
      const imagesResult = await client.query(`select image_url from product_images where product_id = $1 order by sort_order`, [req.params.id]);
      
      return { 
        ...updatedProduct, 
        images: data.images !== undefined ? data.images : imagesResult.rows.map(img => img.image_url)
      };
    });

    res.json({ product });
  } catch (error) {
    if (error.message === "Product not found") {
      return res.status(404).json({ error: error.message });
    }
    next(error);
  }
});

router.delete("/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const result = await query(`delete from products where id = $1 returning id`, [req.params.id]);
    if (!result.rowCount) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
