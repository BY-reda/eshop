import { Router } from "express";
import { z } from "zod";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const bodySchema = z.object({ productId: z.string().uuid() });

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const result = await query(
      `select
         w.id,
         w.created_at,
         p.id as product_id,
         p.name,
         p.price,
         p.original_price,
         p.image,
         p.description,
         p.in_stock,
         p.featured,
         p.is_new
       from wishlist w
       join products p on p.id = w.product_id
       where w.user_id = $1
       order by w.created_at desc`,
      [req.user.id]
    );
    res.json({ wishlist: result.rows });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const data = bodySchema.parse(req.body);
    const result = await query(
      `insert into wishlist (user_id, product_id)
       values ($1, $2)
       on conflict (user_id, product_id) do nothing
       returning *`,
      [req.user.id, data.productId]
    );

    if (!result.rowCount) {
      return res.status(200).json({ message: "Already in wishlist" });
    }

    res.status(201).json({ wishlistItem: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.delete("/:productId", async (req, res, next) => {
  try {
    const result = await query(
      `delete from wishlist where user_id = $1 and product_id = $2 returning id`,
      [req.user.id, req.params.productId]
    );
    if (!result.rowCount) {
      return res.status(404).json({ error: "Wishlist item not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
