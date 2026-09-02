-- Una postulación por persona y vacante. Se conserva la más antigua si hay duplicados.

DELETE FROM "JobApplication" a
USING "JobApplication" b
WHERE a."vacanteId" = b."vacanteId"
  AND a."applicantId" = b."applicantId"
  AND a.id > b.id;

CREATE UNIQUE INDEX IF NOT EXISTS "JobApplication_vacanteId_applicantId_key" ON "JobApplication"("vacanteId", "applicantId");
