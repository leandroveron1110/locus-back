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
  id: string;

  commandId: string;
  deliveryCompanyId: string;
  destinationAddress?: string | undefined;
  destinationLatitude?: number | undefined;
  destinationLongitude?: number | undefined;
  quotedCost?: number | undefined;
  paymentAmount?: number | undefined;
  distanceKm?: number | undefined;
  destinationStatus: DestinationStatus;
  status: DeliveryStopStatus;
  notes: string | undefined;
}

export interface DeliveryStopStatusRecord {
  readonly stopId: string;
  readonly status: DeliveryStopStatus;
  readonly commandId: string;
  readonly logisticsOriginId: string | null;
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
  readonly distanceKm: number | null;
  readonly quotedCost: number | null;
  readonly paymentAmount: number | null;
  readonly notes: string | null;

  readonly actorType: ActorType;
  readonly actorId: string | null;
  readonly reason: string | null;
}

export interface DeliveryStopRepositoryPort {
  createMany(
    records: readonly CreateDeliveryStopRecord[],
  ): Promise<CreatedDeliveryStop[]>;

  findStatusById(
    stopId: string,
    deliveryCompanyId: string,
  ): Promise<DeliveryStopStatusRecord | null>;

  forceUpdateStatus(
    stopId: string,
    deliveryCompanyId: string,
    nextStatus: DeliveryStopStatus,
    occurredAt: Date,
  ): Promise<boolean>;

  accept(stopId: string, deliveryCompanyId: string): Promise<boolean>;
  pickUp(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean>;

  deliver(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean>;

  fail(
    stopId: string,
    deliveryCompanyId: string,
    failureReason: string,
  ): Promise<boolean>;

  cancel(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean>;

  findDestinationById(
    stopId: string,
    deliveryCompanyId: string,
  ): Promise<DeliveryStopDestinationRecord | null>;

  updateDestination(record: UpdateDestinationRecord): Promise<boolean>;

  confirmDestination(
    stopId: string,
    deliveryCompanyId: string,
    actorType: ActorType,
    actorId: string | null,
    confirmedAt: Date,
  ): Promise<boolean>;
}
