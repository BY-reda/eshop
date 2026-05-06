import { Router } from "express";
import { z } from "zod";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const createSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().int().positive().default(1),
  size: z.string().trim().default(""),
  color: z.string().trim().default(""),
});

const updateSchema = z.object({
  quantity: z.coerce.number().int().positive(),
});

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const result = await query(
      `select
         c.id,
         c.quantity,
         c.size,
         c.color,
         c.created_at,
         p.id as product_id,
         p.name,
         p.price,
         p.original_price,
         p.image,
         p.in_stock
       from cart_items c
       join products p on p.id = c.product_id
       where c.user_id = $1
       order by c.created_at desc`,
      [req.user.id]
    );
    res.json({ cart: result.rows });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const result = await query(
      `insert into cart_items (user_id, product_id, quantity, size, color)
       values ($1, $2, $3, $4, $5)
       on conflict (user_id, product_id, size, color)
       do update set quantity = cart_items.quantity + excluded.quantity
       returning *`,
      [req.user.id, data.productId, data.quantity, data.size, data.color]
    );
    res.status(201).json({ cartItem: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const data = updateSchema.parse(req.body);
    const result = await query(
      `update cart_items set quantity = $1 where id = $2 and user_id = $3 returning *`,
      [data.quantity, req.params.id, req.user.id]
    );
    if (!result.rowCount) {
      return res.status(404).json({ error: "Cart item not found" });
    }
    res.json({ cartItem: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await query(`delete from cart_items where id = $1 and user_id = $2 returning id`, [req.params.id, req.user.id]);
    if (!result.rowCount) {
      return res.status(404).json({ error: "Cart item not found" });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

router.delete("/", async (req, res, next) => {
  try {
    await query(`delete from cart_items where user_id = $1`, [req.user.id]);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
