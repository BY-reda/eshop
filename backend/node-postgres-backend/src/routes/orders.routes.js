import { Router } from "express";
import { z } from "zod";
import { query, withTransaction } from "../db.js";
import { requireAuth, requireRole, optionalAuth } from "../middleware/auth.js";

const router = Router();

const createOrderSchema = z.object({
  shippingName: z.string().trim().min(1).max(120),
  shippingEmail: z.string().email(),
  shippingPhone: z.string().trim().optional().nullable(),
  shippingAddress: z.string().trim().min(1),
  shippingCity: z.string().trim().min(1),
  shippingPostalCode: z.string().trim().min(1),
  shippingCountry: z.string().trim().min(1),
  notes: z.string().trim().optional().nullable(),
  clearCart: z.boolean().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.coerce.number().int().positive(),
    size: z.string().trim().optional().nullable(),
    color: z.string().trim().optional().nullable(),
  })).min(1),
});

const statusSchema = z.object({
  status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]),
});

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const result = await query(
      `select id, total, status, shipping_name, shipping_city, shipping_country, created_at, updated_at
       from orders
       where user_id = $1
       order by created_at desc`,
      [req.user.id]
    );
    res.json({ orders: result.rows });
  } catch (error) {
    next(error);
  }
});

// IMPORTANT: this specific route must come before /:id to avoid Express
// matching "admin" as a UUID-shaped param.
router.get("/admin/stats", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const revenueResult = await query(`select sum(total) as total_revenue from orders where status != 'cancelled'`);
    const ordersCount   = await query(`select count(*) as total_orders from orders`);
    const activeOrders  = await query(`select count(*) as active_orders from orders where status not in ('delivered', 'cancelled')`);

    // Granular stock breakdown (product level)
    const stockResult = await query(`
      select
        count(*) filter (where in_stock = false)  as out_of_stock,
        count(*) filter (where in_stock = true)   as in_stock_count,
        count(*)                                  as total_products
      from products
    `);

    // Variant-level stock stats
    const variantStats = await query(`
      select
        coalesce(sum(quantity), 0)                                             as total_units,
        count(distinct product_id) filter (where quantity = 0)                as products_with_zero_variants,
        count(*) filter (where quantity = 0)                                   as zero_stock_variants,
        count(*) filter (where quantity > 0 and quantity <= 5)                 as low_stock_variants,
        count(distinct product_id) filter (where quantity > 0 and quantity <= 5) as products_low_stock
      from product_variants
    `);

    // Top 5 products with lowest total variant stock
    const lowStockProducts = await query(`
      select p.name, coalesce(sum(v.quantity), 0) as total_qty
      from products p
      left join product_variants v on v.product_id = p.id
      group by p.id, p.name
      having coalesce(sum(v.quantity), 0) <= 10
      order by total_qty asc
      limit 5
    `);

    // Weekly sales data (last 7 days)
    const weeklySales = await query(`
      select date_trunc('day', created_at) as day, sum(total) as revenue
      from orders
      where created_at > now() - interval '7 days' and status != 'cancelled'
      group by day
      order by day asc
    `);

    const outOfStock    = parseInt(stockResult.rows[0].out_of_stock);
    const inStockCount  = parseInt(stockResult.rows[0].in_stock_count);
    const totalProducts = parseInt(stockResult.rows[0].total_products);

    res.json({
      totalRevenue:         parseFloat(revenueResult.rows[0].total_revenue || 0),
      totalOrders:          parseInt(ordersCount.rows[0].total_orders),
      activeOrders:         parseInt(activeOrders.rows[0].active_orders),
      outOfStock,
      inStockCount,
      totalProducts,
      // New variant-level fields
      totalUnits:           parseInt(variantStats.rows[0].total_units || 0),
      zeroStockVariants:    parseInt(variantStats.rows[0].zero_stock_variants || 0),
      lowStockVariants:     parseInt(variantStats.rows[0].low_stock_variants || 0),
      productsLowStock:     parseInt(variantStats.rows[0].products_low_stock || 0),
      productsZeroVariants: parseInt(variantStats.rows[0].products_with_zero_variants || 0),
      lowStockProducts:     lowStockProducts.rows.map(r => ({ name: r.name, qty: parseInt(r.total_qty) })),
      weeklySales: weeklySales.rows.map(row => ({
        date:    new Date(row.day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        revenue: parseFloat(row.revenue)
      }))
    });
  } catch (error) {
    next(error);
  }
});

router.get("/admin/all", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const { status } = req.query;
    const params = [];
    const clauses = [];

    if (status) {
      params.push(status);
      clauses.push(`o.status = $${params.length}::order_status`);
    }

    const where = clauses.length ? `where ${clauses.join(" and ")}` : "";
    const result = await query(
      `select o.id, o.total, o.status, o.shipping_name, o.shipping_city,
              o.shipping_country, o.created_at, o.updated_at,
              coalesce(u.email, o.shipping_email) as email, u.full_name
       from orders o
       left join app_users u on u.id = o.user_id
       ${where}
       order by o.created_at desc`,
      params
    );
    res.json({ orders: result.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const rolesResult = await query(`select role from user_roles where user_id = $1`, [req.user.id]);
    const isAdmin = rolesResult.rows.some((row) => row.role === "admin");

    const orderResult = await query(
      `select o.*, coalesce(u.email, o.shipping_email) as email, u.full_name
       from orders o
       left join app_users u on u.id = o.user_id
       where o.id = $1 and ($2::boolean = true or o.user_id = $3)`,
      [req.params.id, isAdmin, req.user.id]
    );

    if (!orderResult.rowCount) {
      return res.status(404).json({ error: "Order not found" });
    }

    const itemsResult = await query(
      `select id, product_id, product_name, price, quantity, size, color from order_items where order_id = $1`,
      [req.params.id]
    );

    res.json({ order: { ...orderResult.rows[0], items: itemsResult.rows } });
  } catch (error) {
    next(error);
  }
});

router.post("/", optionalAuth, async (req, res, next) => {
  try {
    const data = createOrderSchema.parse(req.body);
    const order = await withTransaction(async (client) => {
      const productIds = [...new Set(data.items.map((item) => item.productId))];
      const productsResult = await client.query(
        `select id, name, price, in_stock from products where id = any($1::uuid[])`,
        [productIds]
      );

      const productMap = new Map(productsResult.rows.map((row) => [row.id, row]));
      if (productMap.size !== productIds.length) {
        throw new Error("One or more products do not exist");
      }

      // Stock validation — product-level boolean (covers products without variants)
      const outOfStock = data.items.filter((item) => !productMap.get(item.productId)?.in_stock);
      if (outOfStock.length > 0) {
        const names = outOfStock.map((i) => productMap.get(i.productId)?.name).join(", ");
        const err = new Error(`The following items are out of stock: ${names}`);
        err.statusCode = 422;
        throw err;
      }

      const normalizedItems = data.items.map((item) => {
        const product = productMap.get(item.productId);
        return {
          ...item,
          productName: product.name,
          price: Number(product.price),
          lineTotal: Number(product.price) * item.quantity,
        };
      });

      const total = normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0);
      const orderResult = await client.query(
        `insert into orders (
           user_id, total, shipping_name, shipping_email, shipping_phone, shipping_address, shipping_city, shipping_postal_code, shipping_country, notes
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         returning *`,
        [
          req.user?.id || null,
          total,
          data.shippingName,
          data.shippingEmail,
          data.shippingPhone ?? null,
          data.shippingAddress,
          data.shippingCity,
          data.shippingPostalCode,
          data.shippingCountry,
          data.notes ?? null,
        ]
      );

      const createdOrder = orderResult.rows[0];
      for (const item of normalizedItems) {
        await client.query(
          `insert into order_items (order_id, product_id, product_name, price, quantity, size, color)
           values ($1, $2, $3, $4, $5, $6, $7)`,
          [
            createdOrder.id,
            item.productId,
            item.productName,
            item.price,
            item.quantity,
            item.size ?? null,
            item.color ?? null,
          ]
        );

        // ── Decrement product_variant stock ─────────────────────────────
        if (item.size && item.color) {
          // Check if this product uses the variant system
          const variantCheck = await client.query(
            `select id, quantity from product_variants where product_id = $1 and size = $2 and color = $3`,
            [item.productId, item.size, item.color]
          );

          if (variantCheck.rowCount > 0) {
            const variant = variantCheck.rows[0];
            if (variant.quantity < item.quantity) {
              const productName = productMap.get(item.productId)?.name;
              const err = new Error(
                `Not enough stock for "${productName}" — ${item.color} / ${item.size}. Available: ${variant.quantity}`
              );
              err.statusCode = 422;
              throw err;
            }
            // Decrement — the DB trigger auto-updates products.in_stock
            await client.query(
              `update product_variants
               set quantity = quantity - $1, updated_at = now()
               where id = $2`,
              [item.quantity, variant.id]
            );
          }
          // If no variant row exists, fall back to product-level in_stock (backward compat)
        }
      }

      if (data.clearCart && req.user?.id) {
        await client.query(`delete from cart_items where user_id = $1`, [req.user.id]);
      }

      return createdOrder;
    });

    res.status(201).json({ order });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", requireAuth, requireRole("admin"), async (req, res, next) => {
  try {
    const data = statusSchema.parse(req.body);
    const result = await query(
      `update orders set status = $1 where id = $2 returning *`,
      [data.status, req.params.id]
    );
    if (!result.rowCount) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.json({ order: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
