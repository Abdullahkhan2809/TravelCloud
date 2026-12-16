-- Cover photo URL; the file itself lives in object storage.
ALTER TABLE "packages" ADD COLUMN "coverImageUrl" TEXT;
