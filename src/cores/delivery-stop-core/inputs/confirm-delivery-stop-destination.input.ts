
import { ActorType } from '../domain/enums/delivery-stop.enum';

export interface ConfirmDeliveryStopDestinationInput {
  readonly stopId: string;
  readonly deliveryCompanyId: string;
  readonly actorType: ActorType;
  readonly actorId?: string | null;
}
