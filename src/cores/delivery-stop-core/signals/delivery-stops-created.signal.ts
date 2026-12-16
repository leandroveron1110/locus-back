import { DeliveryStopStatus } from "@prisma/client";
import { DestinationStatus } from "../public";

export interface StopCreatedSignal {
    commandId: string;
    deliveryCompanyId: string;
    destinationAddress: string | null;
    destinationLatitude: number | null;
    destinationLongitude: number | null;
    quotedCost: number | undefined;
    paymentAmount: number | undefined;
    distanceKm: number | undefined;
    destinationStatus: DestinationStatus;
    status: DeliveryStopStatus;
    notes: string | null;

}

export class DeliveryStopsCreatedSignal {
  public readonly stopIds: readonly string[];

  constructor(
    public readonly commandId: string,
    public readonly destinationAddress: string | null,
    destinationLatitude: number | null,
    destinationLongitude: number | null,
    quotedCost: number | null,
    paymentAmount: number | null,
    distanceKm: number | null,
    status: DeliveryStopStatus,
    stopIds: readonly string[],
  ) {
    this.stopIds = Object.freeze([...stopIds]);
    Object.freeze(this);
  }

  get total(): number {
    return this.stopIds.length;
  }
}