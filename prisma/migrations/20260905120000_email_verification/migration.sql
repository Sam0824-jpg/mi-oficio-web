-- Tokens de verificación de correo (solo el hash) y las cuentas que ya
-- existían se marcan verificadas para no echar a nadie al desplegar.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifyToken" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "emailVerifyTokenExpiry" TIMESTAMP(3);

UPDATE "User"
SET "emailVerified" = COALESCE("emailVerified", "createdAt")
WHERE "emailVerified" IS NULL;
