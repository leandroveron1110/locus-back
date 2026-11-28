export class DeliveryStopError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = 'DeliveryStopError';
  }
}