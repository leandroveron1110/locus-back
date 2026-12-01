// fail-delivery-stop.input.ts
export interface FailDeliveryStopInput {
  readonly stopId: string;
  readonly deliveryCompanyId: string;
  // readonly courierId: string;
  readonly failureReason: string;
}