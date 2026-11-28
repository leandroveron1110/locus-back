
import { ActorType } from '../domain/enums/delivery-stop.enum';

export interface UpdateDeliveryStopDestinationInput {
  readonly stopId: string;
  readonly deliveryCompanyId: string;

  readonly address: string;
  readonly latitude?: number | null;
  readonly longitude?: number | null;

  readonly actorType: ActorType;
  readonly actorId?: string | null;
  readonly reason?: string | null;
}
