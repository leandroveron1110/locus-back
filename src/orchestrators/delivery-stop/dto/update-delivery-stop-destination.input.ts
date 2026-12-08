import { ActorType } from "src/cores/delivery-stop-core/public";


export interface UpdateDeliveryStopDestinationDto {
  readonly stopId: string;
  readonly deliveryCompanyId: string;

  readonly address: string;
  readonly latitude?: number | null;
  readonly longitude?: number | null;
  readonly distanceKm: number | null;
  readonly quotedCost: number | null;
  readonly paymentAmount: number | null;
  readonly notes: string | null;

  readonly actorType: ActorType;
  readonly actorId?: string | null;
  readonly reason?: string | null;
  readonly commandId: string;
}
