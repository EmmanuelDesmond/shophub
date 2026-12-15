CREATE TABLE IF NOT EXISTS public.app_documents (
    collection text NOT NULL CHECK (collection IN (
        'users',
        'products',
        'orders',
        'categories',
        'coupons',
        'payouts',
        'return_requests',
        'support_tickets',
        'store_settings',
        'audit_logs'
    )),
    id uuid NOT NULL,
    data jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (collection, id)
);

CREATE INDEX IF NOT EXISTS app_documents_collection_created_idx
    ON public.app_documents (collection, created_at DESC);
CREATE INDEX IF NOT EXISTS app_documents_collection_updated_idx
    ON public.app_documents (collection, updated_at DESC);
CREATE INDEX IF NOT EXISTS app_documents_data_gin_idx
    ON public.app_documents USING gin (data jsonb_path_ops);
CREATE INDEX IF NOT EXISTS app_documents_product_search_idx
    ON public.app_documents USING gin (
        to_tsvector(
            'simple',
            COALESCE(data->>'name', '') || ' ' ||
            COALESCE(data->>'description', '') || ' ' ||
            COALESCE(data->>'tags', '')
        )
    )
    WHERE collection = 'products';
CREATE INDEX IF NOT EXISTS app_documents_product_price_idx
    ON public.app_documents ((NULLIF(data #>> ARRAY['price'], '')::numeric))
    WHERE collection = 'products';
CREATE INDEX IF NOT EXISTS app_documents_product_stock_idx
    ON public.app_documents ((NULLIF(data #>> ARRAY['stock'], '')::numeric))
    WHERE collection = 'products';
CREATE UNIQUE INDEX IF NOT EXISTS app_documents_user_email_idx
    ON public.app_documents (lower(data->>'email'))
    WHERE collection = 'users';
CREATE UNIQUE INDEX IF NOT EXISTS app_documents_user_username_idx
    ON public.app_documents (lower(data->>'username'))
    WHERE collection = 'users' AND data->>'username' IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS app_documents_user_google_id_idx
    ON public.app_documents ((data->>'googleId'))
    WHERE collection = 'users' AND data->>'googleId' IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS app_documents_coupon_code_idx
    ON public.app_documents (upper(data->>'code'))
    WHERE collection = 'coupons';
CREATE UNIQUE INDEX IF NOT EXISTS app_documents_store_settings_key_idx
    ON public.app_documents ((data->>'key'))
    WHERE collection = 'store_settings';

UPDATE public.app_documents
SET data = jsonb_set(data, '{supportEmail}', to_jsonb('bayastores1@gmail.com'::text), true),
    updated_at = now()
WHERE collection = 'store_settings'
    AND data->>'supportEmail' = 'support@baya.store';

ALTER TABLE public.app_documents ENABLE ROW LEVEL SECURITY;
