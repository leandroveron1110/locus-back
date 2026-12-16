
export type CourierStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "SUSPENDED"
  | "BANNED";

export interface CourierEligibilityModel {
  readonly id: string;
  readonly deliveryCompanyId: string;
  readonly fullName: string;
  readonly courierNumber: number;
  readonly phone: string | null;

  readonly status: CourierStatus;
  readonly isAvailable: boolean;
}
