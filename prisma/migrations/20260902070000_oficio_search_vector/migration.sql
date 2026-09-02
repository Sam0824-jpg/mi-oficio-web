-- Columna de búsqueda en español (stemming) + índices trgm para categorías y zona.
-- pg_trgm ya se habilitó en 20260828190000_stripe_events_search_trgm.

ALTER TABLE "Oficio" ADD COLUMN IF NOT EXISTS "search_vector" tsvector
GENERATED ALWAYS AS (
    setweight(to_tsvector('spanish', coalesce("titulo", '')), 'A') ||
    setweight(to_tsvector('spanish', coalesce("descripcion", '')), 'B')
) STORED;

CREATE INDEX IF NOT EXISTS "Oficio_search_vector_idx" ON "Oficio" USING GIN ("search_vector");

CREATE INDEX IF NOT EXISTS "Category_name_trgm_idx" ON "Category" USING gin ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Category_slug_trgm_idx" ON "Category" USING gin ("slug" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS "Oficio_localidad_trgm_idx" ON "Oficio" USING gin ("localidad" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Oficio_estado_trgm_idx" ON "Oficio" USING gin ("estado" gin_trgm_ops);
