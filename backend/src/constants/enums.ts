export enum AppointmentStatus {
  PENDING = "PENDING", // awaiting payment
  CONFIRMED = "CONFIRMED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
  NO_SHOW = "NO_SHOW",
}

export enum ReservationStatus {
  HELD = "HELD",
  CONVERTED = "CONVERTED",
}

export enum PaymentStatus {
  CREATED = "CREATED",
  PAID = "PAID",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
  PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED",
}

export enum PaymentType {
  FULL = "FULL",
  ADVANCE = "ADVANCE",
  BALANCE = "BALANCE",
  CANCELLATION_FEE = "CANCELLATION_FEE",
}

export enum PaymentProviderName {
  STRIPE = "stripe",
  RAZORPAY = "razorpay",
  NOWPAYMENTS = "nowpayments",
}

export enum ResourceType {
  CONSULTATION_ROOM = "CONSULTATION_ROOM",
  TREATMENT_ROOM = "TREATMENT_ROOM",
  EQUIPMENT = "EQUIPMENT",
  SERVICE_STATION = "SERVICE_STATION",
}

/** 0 = Sunday … 6 = Saturday (matches JS Date.getUTCDay). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
