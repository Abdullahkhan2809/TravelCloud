-- Add travel dates and seat capacity to packages.
ALTER TABLE "packages"
  ADD COLUMN "startDate" DATE,
  ADD COLUMN "endDate" DATE,
  ADD COLUMN "capacity" INTEGER,
  ADD COLUMN "bookedSeats" INTEGER NOT NULL DEFAULT 0;

-- Rows created before this migration get placeholder values (30 days out, 20 seats);
-- agencies should edit them with real dates.
UPDATE "packages"
SET "startDate" = CURRENT_DATE + 30,
    "endDate" = CURRENT_DATE + 30 + ("durationDays" - 1),
    "capacity" = 20;

ALTER TABLE "packages"
  ALTER COLUMN "startDate" SET NOT NULL,
  ALTER COLUMN "endDate" SET NOT NULL,
  ALTER COLUMN "capacity" SET NOT NULL;

-- Database-level guarantees, so even a buggy caller cannot overbook.
ALTER TABLE "packages"
  ADD CONSTRAINT "packages_capacity_check" CHECK ("capacity" > 0),
  ADD CONSTRAINT "packages_booked_seats_check" CHECK ("bookedSeats" >= 0 AND "bookedSeats" <= "capacity"),
  ADD CONSTRAINT "packages_dates_check" CHECK ("endDate" >= "startDate");

CREATE INDEX "packages_status_startDate_idx" ON "packages"("status", "startDate");
