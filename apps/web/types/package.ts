export type PackageStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type ItineraryDay = {
  day: number;
  title: string;
  description?: string;
  location?: string;
};

export type TravelPackage = {
  id: string;
  title: string;
  slug: string;
  description: string;
  destination: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  capacity: number;
  bookedSeats: number;
  itinerary: ItineraryDay[];
  price: string;
  currency: string;
  status: PackageStatus;
};
