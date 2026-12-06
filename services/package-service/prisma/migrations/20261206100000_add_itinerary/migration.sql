-- Day-by-day itinerary stored with its package.
ALTER TABLE "packages" ADD COLUMN "itinerary" JSONB NOT NULL DEFAULT '[]';
