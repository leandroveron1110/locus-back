export class DeliveryStopDestinationUpdatedSignal {
  constructor(
    public readonly stopId: string,
    public readonly address: string,
  ) {
    Object.freeze(this);
  }
}