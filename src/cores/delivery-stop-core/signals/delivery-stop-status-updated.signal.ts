import { DeliveryStopStatus } from '../domain/enums/delivery-stop.enum';

export class DeliveryStopStatusUpdatedSignal {
  constructor(
    public readonly stopId: string,
    public readonly logisticsOriginId: string | null,
    public readonly commandId: string,
    public readonly previousStatus: DeliveryStopStatus,
    public readonly newStatus: DeliveryStopStatus,
  ) {
    Object.freeze(this);
  }
}

export class DeliveryStopStatusDeliverySignal {
  constructor(
    public readonly stopId: string,
    public readonly previousStatus: DeliveryStopStatus,
    public readonly newStatus: DeliveryStopStatus,
    public readonly commandId: string
  ) {
    Object.freeze(this);
  }
}