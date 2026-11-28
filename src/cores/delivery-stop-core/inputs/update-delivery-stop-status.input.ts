
import { DeliveryStopStatus } from '../domain/enums/delivery-stop.enum';

export interface UpdateDeliveryStopStatusInput {
  readonly stopId: string;
  readonly deliveryCompanyId: string;

  readonly status: DeliveryStopStatus;
  readonly failureReason?: string | null;
}
