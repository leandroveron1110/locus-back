// deliver-delivery-stop.input.ts
export interface DeliverDeliveryStopInput {
  readonly stopId: string;
  deliveryCompanyId: string;
  readonly courierId: string;
}