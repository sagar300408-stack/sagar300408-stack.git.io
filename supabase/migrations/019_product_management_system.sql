-- ============================================================================
-- 019: Product Management System (Control Center & Client Portal)
-- Idempotent, Safe & Hardened — Follows Originyx Control Center Conventions
-- ============================================================================
-- Preserves:
--   - public.product_status enum ('Concept', 'Development', 'Beta', 'Live',
--     'Deprecated', 'Discontinued') and all existing cc_products rows.
--   - Existing cc_subscriptions rows, historical pricing, and entitlements.
--   - Existing customer portal entitlement policies from migration 013.
--
-- Adds:
--   1. Product portfolio metadata columns on public.cc_products
--      (category, cover_image_url, features, is_featured, published_at,
--       archived_at, created_by, updated_by) + composite unique (id, org_id).
--   2. Monthly subscription plans table public.cc_product_plans
--      (monthly billing only, setup fees incorporated into monthly pricing,
--       included_credits, credit_unit, features, structured entitlements).
--   3. Subscription integrity columns & composite FK on public.cc_subscriptions
--      (plan_id, included_credits, entitlements_snapshot) enforcing that
--      (plan_id, product_id) always match a plan owned by that product.
--   4. Strict owner/admin write authorization via is_org_admin_or_owner(org_id)
--      plus tenant immutability & lifecycle timestamp triggers.
-- ============================================================================

-- ── 0. ENSURE AUTHORIZATION HELPER EXISTS ────────────────────────────────────
CREATE OR REPLACE FUNCTION public.is_org_admin_or_owner(_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.org_id = _org_id
      AND user_roles.user_id = auth.uid()
      AND user_roles.role IN ('owner'::public.oce_role, 'admin'::public.oce_role)
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_org_admin_or_owner(UUID) TO authenticated;


-- ── 1. EXTEND PUBLIC.CC_PRODUCTS (PRESERVING ENUM & EXISTING DATA) ───────────
ALTER TABLE public.cc_products
  ADD COLUMN IF NOT EXISTS category        TEXT,
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
  ADD COLUMN IF NOT EXISTS features        JSONB DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS is_featured     BOOLEAN DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS published_at    TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS archived_at     TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS created_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS updated_by      UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Backfill published_at / archived_at safely for existing rows if unset
UPDATE public.cc_products
SET published_at = COALESCE(published_at, updated_at, created_at)
WHERE status IN ('Live'::public.product_status, 'Beta'::public.product_status)
  AND published_at IS NULL;

UPDATE public.cc_products
SET archived_at = COALESCE(archived_at, updated_at, created_at)
WHERE status = 'Discontinued'::public.product_status
  AND archived_at IS NULL;

-- Composite unique key (id, org_id) for tenant-safe child foreign keys
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND table_name = 'cc_products'
      AND constraint_name = 'uq_cc_products_id_org'
  ) THEN
    ALTER TABLE public.cc_products
      ADD CONSTRAINT uq_cc_products_id_org UNIQUE (id, org_id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_cc_products_org_status
  ON public.cc_products(org_id, status);

CREATE INDEX IF NOT EXISTS idx_cc_products_org_category
  ON public.cc_products(org_id, category);

CREATE INDEX IF NOT EXISTS idx_cc_products_public_status
  ON public.cc_products(status)
  WHERE status IN ('Live'::public.product_status, 'Beta'::public.product_status);


-- ── 2. CREATE PUBLIC.CC_PRODUCT_PLANS (MONTHLY SUBSCRIPTIONS ONLY) ──────────
CREATE TABLE IF NOT EXISTS public.cc_product_plans (
  id                UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  org_id            UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  product_id        UUID NOT NULL,
  name              TEXT NOT NULL,
  slug              TEXT NOT NULL,
  description       TEXT,
  billing_interval  TEXT DEFAULT 'monthly' NOT NULL
                    CONSTRAINT chk_cc_product_plans_monthly CHECK (billing_interval = 'monthly'),
  price_amount      NUMERIC(12,2) CHECK (price_amount IS NULL OR price_amount >= 0),
  currency          TEXT DEFAULT 'INR' NOT NULL,
  is_custom_pricing BOOLEAN DEFAULT false NOT NULL,
  included_credits  INTEGER DEFAULT 0 NOT NULL CHECK (included_credits >= 0),
  credit_unit       TEXT DEFAULT 'credits' NOT NULL,
  features          JSONB DEFAULT '[]'::jsonb NOT NULL,
  entitlements      JSONB DEFAULT '{}'::jsonb NOT NULL,
  is_active         BOOLEAN DEFAULT true NOT NULL,
  is_popular        BOOLEAN DEFAULT false NOT NULL,
  sort_order        INTEGER DEFAULT 0 NOT NULL,
  created_at        TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at        TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT fk_cc_product_plans_product_org
    FOREIGN KEY (product_id, org_id) REFERENCES public.cc_products(id, org_id) ON DELETE CASCADE,
  CONSTRAINT uq_cc_product_plans_product_slug UNIQUE (product_id, slug),
  CONSTRAINT uq_cc_product_plans_id_product UNIQUE (id, product_id),
  CONSTRAINT uq_cc_product_plans_id_org UNIQUE (id, org_id),
  CONSTRAINT chk_cc_product_plans_pricing CHECK (is_custom_pricing = true OR price_amount IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_cc_product_plans_org_id
  ON public.cc_product_plans(org_id);

CREATE INDEX IF NOT EXISTS idx_cc_product_plans_product_sort
  ON public.cc_product_plans(product_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_cc_product_plans_active
  ON public.cc_product_plans(product_id, is_active);


-- ── 3. EXTEND PUBLIC.CC_SUBSCRIPTIONS FOR PLAN & ENTITLEMENT INTEGRITY ──────
ALTER TABLE public.cc_subscriptions
  ADD COLUMN IF NOT EXISTS plan_id               UUID,
  ADD COLUMN IF NOT EXISTS included_credits      INTEGER CHECK (included_credits IS NULL OR included_credits >= 0),
  ADD COLUMN IF NOT EXISTS entitlements_snapshot JSONB DEFAULT '{}'::jsonb NOT NULL;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND table_name = 'cc_subscriptions'
      AND constraint_name = 'fk_cc_subscriptions_plan_product'
  ) THEN
    -- MATCH SIMPLE (default) permits legacy rows where plan_id IS NULL while
    -- strictly enforcing that any non-null plan_id belongs to product_id.
    -- ON DELETE RESTRICT prevents deleting a plan referenced by subscriptions.
    ALTER TABLE public.cc_subscriptions
      ADD CONSTRAINT fk_cc_subscriptions_plan_product
      FOREIGN KEY (plan_id, product_id)
      REFERENCES public.cc_product_plans(id, product_id)
      ON DELETE RESTRICT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_cc_subscriptions_plan_id
  ON public.cc_subscriptions(plan_id);


-- ── 4. INTEGRITY, AUTHORIZATION & SNAPSHOT TRIGGERS ──────────────────────────

-- 4a. cc_products integrity & lifecycle trigger
CREATE OR REPLACE FUNCTION public.validate_cc_products_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Block organization reassignment
  IF TG_OP = 'UPDATE' AND NEW.org_id IS DISTINCT FROM OLD.org_id THEN
    RAISE EXCEPTION 'Organization reassignment on cc_products is not permitted';
  END IF;

  -- Defense-in-depth: enforce owner/admin role for authenticated callers
  IF auth.uid() IS NOT NULL AND NOT public.is_org_admin_or_owner(NEW.org_id) THEN
    RAISE EXCEPTION 'Permission denied: only organization owners and admins can manage products';
  END IF;

  -- Clean required fields
  NEW.name := btrim(NEW.name);
  NEW.slug := btrim(NEW.slug);

  IF NEW.name = '' OR NEW.slug = '' THEN
    RAISE EXCEPTION 'Product name and slug are required';
  END IF;

  -- Track actor and timestamps
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := COALESCE(NEW.created_by, auth.uid());
    NEW.updated_by := COALESCE(NEW.updated_by, auth.uid());
  ELSE
    NEW.updated_at := timezone('utc'::text, now());
    NEW.updated_by := COALESCE(auth.uid(), NEW.updated_by, OLD.updated_by);
  END IF;

  -- Lifecycle timestamps
  IF NEW.status IN ('Live'::public.product_status, 'Beta'::public.product_status) THEN
    NEW.published_at := COALESCE(
      NEW.published_at,
      CASE WHEN TG_OP = 'UPDATE' THEN OLD.published_at ELSE NULL END,
      timezone('utc'::text, now())
    );
    NEW.archived_at := NULL;
  ELSIF NEW.status = 'Discontinued'::public.product_status THEN
    NEW.archived_at := COALESCE(NEW.archived_at, timezone('utc'::text, now()));
  ELSIF NEW.status = 'Concept'::public.product_status THEN
    NEW.published_at := NULL;
    NEW.archived_at := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cc_products_integrity ON public.cc_products;
CREATE TRIGGER trg_cc_products_integrity
  BEFORE INSERT OR UPDATE ON public.cc_products
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_cc_products_integrity();


-- 4b. cc_product_plans integrity trigger
CREATE OR REPLACE FUNCTION public.validate_cc_product_plans_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.org_id IS DISTINCT FROM OLD.org_id THEN
      RAISE EXCEPTION 'Organization reassignment on cc_product_plans is not permitted';
    END IF;
    IF NEW.product_id IS DISTINCT FROM OLD.product_id THEN
      RAISE EXCEPTION 'Product reassignment on cc_product_plans is not permitted';
    END IF;
    NEW.updated_at := timezone('utc'::text, now());
  END IF;

  IF auth.uid() IS NOT NULL AND NOT public.is_org_admin_or_owner(NEW.org_id) THEN
    RAISE EXCEPTION 'Permission denied: only organization owners and admins can manage product plans';
  END IF;

  NEW.name := btrim(NEW.name);
  NEW.slug := btrim(NEW.slug);
  NEW.billing_interval := 'monthly';

  IF NEW.name = '' OR NEW.slug = '' THEN
    RAISE EXCEPTION 'Plan name and slug are required';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cc_product_plans_integrity ON public.cc_product_plans;
CREATE TRIGGER trg_cc_product_plans_integrity
  BEFORE INSERT OR UPDATE ON public.cc_product_plans
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_cc_product_plans_integrity();


-- 4c. cc_subscriptions historical pricing & entitlements snapshot trigger
CREATE OR REPLACE FUNCTION public.snapshot_cc_subscription_plan()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan RECORD;
BEGIN
  IF NEW.plan_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.plan_id IS DISTINCT FROM OLD.plan_id) THEN
    SELECT id, org_id, product_id, name, price_amount, currency, included_credits, entitlements
    INTO v_plan
    FROM public.cc_product_plans
    WHERE id = NEW.plan_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Referenced product plan does not exist';
    END IF;

    IF v_plan.product_id IS DISTINCT FROM NEW.product_id THEN
      RAISE EXCEPTION 'Selected plan does not belong to the specified product';
    END IF;

    IF v_plan.org_id IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'Selected plan does not belong to the specified organization';
    END IF;

    -- Snapshot historical plan fields if not explicitly supplied
    IF NULLIF(btrim(COALESCE(NEW.plan_name, '')), '') IS NULL THEN
      NEW.plan_name := v_plan.name;
    END IF;
    IF NEW.value IS NULL THEN
      NEW.value := v_plan.price_amount;
    END IF;
    IF NULLIF(btrim(COALESCE(NEW.currency, '')), '') IS NULL THEN
      NEW.currency := v_plan.currency;
    END IF;
    IF NEW.included_credits IS NULL THEN
      NEW.included_credits := v_plan.included_credits;
    END IF;
    IF NEW.entitlements_snapshot IS NULL OR NEW.entitlements_snapshot = '{}'::jsonb THEN
      NEW.entitlements_snapshot := COALESCE(v_plan.entitlements, '{}'::jsonb);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.updated_at := timezone('utc'::text, now());
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cc_subscriptions_snapshot_plan ON public.cc_subscriptions;
CREATE TRIGGER trg_cc_subscriptions_snapshot_plan
  BEFORE INSERT OR UPDATE ON public.cc_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.snapshot_cc_subscription_plan();


-- ── 5. ROW LEVEL SECURITY POLICIES ───────────────────────────────────────────

-- 5a. cc_products RLS (Admin/Owner write; Org members + Public/Subscribers read)
ALTER TABLE public.cc_products ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  -- Remove overly permissive member-write policy from 011/012
  DROP POLICY IF EXISTS "Org members can manage products" ON public.cc_products;

  -- Org members can view internal portfolio
  DROP POLICY IF EXISTS "Org members can view org products" ON public.cc_products;
  CREATE POLICY "Org members can view org products"
    ON public.cc_products FOR SELECT
    USING (public.is_org_member(org_id));

  -- Public and authenticated users can view published products (Live or Beta)
  DROP POLICY IF EXISTS "Public can view published products" ON public.cc_products;
  CREATE POLICY "Public can view published products"
    ON public.cc_products FOR SELECT
    USING (status IN ('Live'::public.product_status, 'Beta'::public.product_status));

  -- Preserve subscriber access even if unpublished/deprecated/archived
  DROP POLICY IF EXISTS "Subscribers can view their assigned products" ON public.cc_products;
  CREATE POLICY "Subscribers can view their assigned products"
    ON public.cc_products FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM public.cc_subscriptions s
        WHERE s.product_id = cc_products.id
          AND public.is_org_member(s.customer_org_id)
      )
    );

  -- Only owners and admins can create, update, or delete products
  DROP POLICY IF EXISTS "Org owners and admins can insert products" ON public.cc_products;
  CREATE POLICY "Org owners and admins can insert products"
    ON public.cc_products FOR INSERT
    WITH CHECK (public.is_org_admin_or_owner(org_id));

  DROP POLICY IF EXISTS "Org owners and admins can update products" ON public.cc_products;
  CREATE POLICY "Org owners and admins can update products"
    ON public.cc_products FOR UPDATE
    USING (public.is_org_admin_or_owner(org_id))
    WITH CHECK (public.is_org_admin_or_owner(org_id));

  DROP POLICY IF EXISTS "Org owners and admins can delete products" ON public.cc_products;
  CREATE POLICY "Org owners and admins can delete products"
    ON public.cc_products FOR DELETE
    USING (public.is_org_admin_or_owner(org_id));
END $$;


-- 5b. cc_product_plans RLS
ALTER TABLE public.cc_product_plans ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  -- Org members can view internal plans
  DROP POLICY IF EXISTS "Org members can view org product plans" ON public.cc_product_plans;
  CREATE POLICY "Org members can view org product plans"
    ON public.cc_product_plans FOR SELECT
    USING (public.is_org_member(org_id));

  -- Public can view active plans for published products
  DROP POLICY IF EXISTS "Public can view active plans of published products" ON public.cc_product_plans;
  CREATE POLICY "Public can view active plans of published products"
    ON public.cc_product_plans FOR SELECT
    USING (
      is_active = true
      AND EXISTS (
        SELECT 1 FROM public.cc_products p
        WHERE p.id = cc_product_plans.product_id
          AND p.status IN ('Live'::public.product_status, 'Beta'::public.product_status)
      )
    );

  -- Subscribers can view plans for products they hold a subscription for
  DROP POLICY IF EXISTS "Subscribers can view plans for assigned products" ON public.cc_product_plans;
  CREATE POLICY "Subscribers can view plans for assigned products"
    ON public.cc_product_plans FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM public.cc_subscriptions s
        WHERE s.product_id = cc_product_plans.product_id
          AND public.is_org_member(s.customer_org_id)
      )
    );

  -- Only owners and admins can create, update, or delete plans
  DROP POLICY IF EXISTS "Org owners and admins can insert product plans" ON public.cc_product_plans;
  CREATE POLICY "Org owners and admins can insert product plans"
    ON public.cc_product_plans FOR INSERT
    WITH CHECK (public.is_org_admin_or_owner(org_id));

  DROP POLICY IF EXISTS "Org owners and admins can update product plans" ON public.cc_product_plans;
  CREATE POLICY "Org owners and admins can update product plans"
    ON public.cc_product_plans FOR UPDATE
    USING (public.is_org_admin_or_owner(org_id))
    WITH CHECK (public.is_org_admin_or_owner(org_id));

  DROP POLICY IF EXISTS "Org owners and admins can delete product plans" ON public.cc_product_plans;
  CREATE POLICY "Org owners and admins can delete product plans"
    ON public.cc_product_plans FOR DELETE
    USING (public.is_org_admin_or_owner(org_id));
END $$;
