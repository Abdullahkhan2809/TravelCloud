-- Fix column typo and rename the unused status value to match archivedAt.
ALTER TABLE "packages" RENAME COLUMN "descrption" TO "description";
ALTER TYPE "PackageStatus" RENAME VALUE 'ACTIVATED' TO 'ARCHIVED';
