export class DeliveryStopsCreatedSignal {
  public readonly stopIds: readonly string[];

  constructor(
    public readonly commandId: string,
    stopIds: readonly string[],
  ) {
    this.stopIds = Object.freeze([...stopIds]);
    Object.freeze(this);
  }

  get total(): number {
    return this.stopIds.length;
  }
}