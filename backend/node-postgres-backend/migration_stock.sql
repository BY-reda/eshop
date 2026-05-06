-- ============================================================
-- Migration: Stock Management — product_variants table
-- Run this once against your PostgreSQL database.
-- ============================================================

-- 1. Create the product_variants table
CREATE TABLE IF NOT EXISTS product_variants (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size        TEXT NOT NULL,
  color       TEXT NOT NULL,
  quantity    INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, size, color)
);

-- 2. Index for fast lookups by product
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id
  ON product_variants(product_id);

-- 3. Function: recalculate products.in_stock after any variant change
CREATE OR REPLACE FUNCTION sync_product_in_stock()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_product_id UUID;
  v_total_qty  INTEGER;
BEGIN
  -- Determine which product was affected
  IF TG_OP = 'DELETE' THEN
    v_product_id := OLD.product_id;
  ELSE
    v_product_id := NEW.product_id;
  END IF;

  -- Sum all variant quantities for this product
  SELECT COALESCE(SUM(quantity), 0)
    INTO v_total_qty
    FROM product_variants
   WHERE product_id = v_product_id;

  -- Update products.in_stock accordingly
  UPDATE products
     SET in_stock = (v_total_qty > 0)
   WHERE id = v_product_id;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$;

-- 4. Attach the trigger to product_variants
DROP TRIGGER IF EXISTS trg_sync_in_stock ON product_variants;
CREATE TRIGGER trg_sync_in_stock
  AFTER INSERT OR UPDATE OR DELETE ON product_variants
  FOR EACH ROW EXECUTE FUNCTION sync_product_in_stock();

-- 5. Function: auto-update updated_at on variants
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_variants_updated_at ON product_variants;
CREATE TRIGGER trg_variants_updated_at
  BEFORE UPDATE ON product_variants
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============================================================
-- Done. You can now use the /api/stock endpoints.
-- ============================================================
