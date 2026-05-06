import { Router } from "express";
import slugify from "slugify";
import { z } from "zod";
import { query } from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

const categorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(200).optional().nullable(),
  imageUrl: z.string().optional().nullable(), // some URLs might be relative paths, so remove .url() or handle properly
  isFeatured: z.boolean().optional().default(false),
});

router.get("/", async (req, res, next) => {
  try {
    const { featured } = req.query;
    let queryText = "select id, name, slug, subtitle, image_url, is_featured, created_at from categories";
    if (featured === "true") {
      queryText += " where is_featured = true";
    }
    queryText += " order by name asc";
    
    const result = await query(queryText);
    res.json({ categories: result.rows });
  } catch (error) {
    next(error);
  }
});

router.post("/", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const data = categorySchema.parse(req.body);
    const slug = slugify(data.name, { lower: true, strict: true, trim: true });
    const result = await query(
      `insert into categories (name, slug, subtitle, image_url, is_featured)
       values ($1, $2, $3, $4, $5)
       returning *`,
      [data.name, slug, data.subtitle ?? null, data.imageUrl ?? null, data.isFeatured]
    );
    res.status(201).json({ category: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const data = categorySchema.partial().parse(req.body);
    const current = await query(`select * from categories where id = $1`, [req.params.id]);
    if (!current.rowCount) {
      return res.status(404).json({ error: "Category not found" });
    }

    const merged = {
      name: data.name ?? current.rows[0].name,
      subtitle: data.subtitle === undefined ? current.rows[0].subtitle : data.subtitle,
      imageUrl: data.imageUrl === undefined ? current.rows[0].image_url : data.imageUrl,
      isFeatured: data.isFeatured === undefined ? current.rows[0].is_featured : data.isFeatured,
    };

    const slug = slugify(merged.name, { lower: true, strict: true, trim: true });
    const result = await query(
      `update categories set name = $1, slug = $2, subtitle = $3, image_url = $4, is_featured = $5 where id = $6 returning *`,
      [merged.name, slug, merged.subtitle ?? null, merged.imageUrl ?? null, merged.isFeatured, req.params.id]
    );

    res.json({ category: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const result = await query(`delete from categories where id = $1 returning id`, [req.params.id]);
    if (!result.rowCount) {
      return res.status(404).json({ error: "Category not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
