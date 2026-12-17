export enum DestinationStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
}

export enum DeliveryStopStatus {
  PENDING = 'PENDING',
  ASSIGNED = 'ASSIGNED',
  PICKED_UP = 'PICKED_UP',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum ActorType {
  SYSTEM = 'SYSTEM',
  DISPATCHER = 'DISPATCHER',
  COURIER = 'COURIER',
  BUSINESS = 'BUSINESS',
}