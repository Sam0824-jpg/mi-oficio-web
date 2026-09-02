-- Una reseña por autor y oficio. Se conserva la más reciente si hay duplicados.

DELETE FROM "Review" a
USING "Review" b
WHERE a."authorId" = b."authorId"
  AND a."oficioId" = b."oficioId"
  AND a.id < b.id;

CREATE UNIQUE INDEX IF NOT EXISTS "Review_authorId_oficioId_key" ON "Review"("authorId", "oficioId");
