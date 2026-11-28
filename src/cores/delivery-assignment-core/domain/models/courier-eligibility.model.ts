
export type CourierStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "BANNED";

export interface CourierEligibilityModel {
  readonly id: string;
  readonly deliveryCompanyId: string;

  readonly status: CourierStatus;
  readonly isAvailable: boolean;
}
