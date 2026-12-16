
export type DeliveryStopStatus =
  | "PENDING"
  | "ASSIGNED"
  | "ACCEPTED"
  | "PICKED_UP"
  | "DELIVERED"
  | "FAILED"
  | "CANCELLED";

export type StopAssignmentStatus =
  | "ASSIGNED"
  | "ACCEPTED"
  | "RELEASED"
  | "REASSIGNED"
  | "COMPLETED"
  | "CANCELLED";

export interface DeliveryStopAssignmentModel {
  readonly id: string;
  readonly deliveryCompanyId: string;
  readonly logisticsOriginId: string | null;

  readonly commandId: string;

  readonly activeCourierId: string | null;
  readonly status: DeliveryStopStatus;
}
