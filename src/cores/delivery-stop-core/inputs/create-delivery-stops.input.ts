
export interface CreateDeliveryStopItemInput {
  readonly destinationAddress?: string | null;
  readonly destinationLatitude?: number | null;
  readonly destinationLongitude?: number | null;
  readonly notes?: string | null;
  readonly quotedCost?: number;
  readonly paymentAmount?: number;
  readonly distanceKm?: number;
}

export interface CreateDeliveryStopsInput {
  readonly commandId: string;
  readonly deliveryCompanyId: string;
  readonly stops: readonly CreateDeliveryStopItemInput[];
}
