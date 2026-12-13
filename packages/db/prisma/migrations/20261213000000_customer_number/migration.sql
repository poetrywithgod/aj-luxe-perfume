-- AlterTable
ALTER TABLE "customers" ADD COLUMN "customerNumber" SERIAL NOT NULL;

-- Existing customers were numbered in arbitrary order by the line above;
-- renumber them oldest-first so #CU-001 is the first person who signed up.
-- (The sequence already sits at the row count, so new customers carry on after.)
UPDATE "customers" AS c
SET "customerNumber" = r.n
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY "createdAt", id) AS n
  FROM "customers"
) AS r
WHERE c.id = r.id;

-- CreateIndex
CREATE UNIQUE INDEX "customers_customerNumber_key" ON "customers"("customerNumber");
