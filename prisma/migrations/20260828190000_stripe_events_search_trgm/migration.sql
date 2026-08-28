-- CreateTable
CREATE TABLE "ProcessedStripeEvent" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedStripeEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Post_createdAt_idx" ON "Post"("createdAt");

-- pg_trgm acelera ILIKE '%texto%' de la búsqueda (Hobby/Supabase lo permite).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "Oficio_titulo_trgm_idx" ON "Oficio" USING gin ("titulo" gin_trgm_ops);
CREATE INDEX "Oficio_descripcion_trgm_idx" ON "Oficio" USING gin ("descripcion" gin_trgm_ops);
CREATE INDEX "CatalogItem_name_trgm_idx" ON "CatalogItem" USING gin ("name" gin_trgm_ops);
CREATE INDEX "CatalogItem_description_trgm_idx" ON "CatalogItem" USING gin ("description" gin_trgm_ops);
