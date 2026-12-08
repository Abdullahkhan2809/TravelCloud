export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED";

export type Booking = {
  id: string;
  packageId: string;
  packageTitle: string;
  unitPrice: string;
  totalPrice: string;
  currency: string;
  customerName: string;
  customerEmail: string;
  seats: number;
  status: BookingStatus;
  createdAt: string;
};
