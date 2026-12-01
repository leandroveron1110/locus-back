
import {
  ActorType,
  DeliveryStopStatus,
  DestinationStatus,
} from '../domain/enums/delivery-stop.enum';

export interface CreateDeliveryStopRecord {
  readonly commandId: string;
  readonly deliveryCompanyId: string;

  readonly destinationAddress: string | null;
  readonly destinationLatitude: number | null;
  readonly destinationLongitude: number | null;

  readonly destinationStatus: DestinationStatus;
  readonly status: DeliveryStopStatus;

  readonly quotedCost?: number;
  readonly paymentAmount?: number;
  readonly distanceKm?: number;

  readonly notes: string | null;
}

export interface CreatedDeliveryStop {
  readonly stopId: string;
}

export interface DeliveryStopStatusRecord {
  readonly stopId: string;
  readonly status: DeliveryStopStatus;
}

export interface DeliveryStopDestinationRecord {
  readonly stopId: string;
  readonly address: string | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly destinationStatus: DestinationStatus;
}

export interface UpdateDestinationRecord {
  readonly stopId: string;
  readonly deliveryCompanyId: string;

  readonly previousAddress: string | null;
  readonly previousLatitude: number | null;
  readonly previousLongitude: number | null;
  readonly expectedDestinationStatus: DestinationStatus;

  readonly newAddress: string;
  readonly newLatitude: number | null;
  readonly newLongitude: number | null;

  readonly actorType: ActorType;
  readonly actorId: string | null;
  readonly reason: string | null;
}

export interface DeliveryStopRepositoryPort {
  createMany(
    records: readonly CreateDeliveryStopRecord[],
  ): Promise<readonly CreatedDeliveryStop[]>;

  findStatusById(
    stopId: string,
    deliveryCompanyId: string,
  ): Promise<DeliveryStopStatusRecord | null>;

  updateStatus(
    stopId: string,
    deliveryCompanyId: string,
    expectedStatus: DeliveryStopStatus,
    nextStatus: DeliveryStopStatus,
    failureReason: string | null,
    occurredAt: Date,
  ): Promise<boolean>;

  findDestinationById(
    stopId: string,
    deliveryCompanyId: string,
  ): Promise<DeliveryStopDestinationRecord | null>;

  updateDestination(
    record: UpdateDestinationRecord,
  ): Promise<boolean>;

  confirmDestination(
    stopId: string,
    deliveryCompanyId: string,
    actorType: ActorType,
    actorId: string | null,
    confirmedAt: Date,
  ): Promise<boolean>;
  
}
