export const REALTIME_ROOMS = {
  DELIVERY_OPERATIONS: 'delivery:operations',
  node: (nodeId: string) => `node:${nodeId}` as const,
  courier: (courierId: string) => `courier:${courierId}` as const,
  logisticsOrigin: (logisticsOriginId: string) =>
    `logistics-origin:${logisticsOriginId}:operations` as const,
} as const;

export type DeliveryRoom = typeof REALTIME_ROOMS.DELIVERY_OPERATIONS;

export type NodeRoom = `node:${string}`;

export type CourierPrivateRoom = `courier:${string}`;

export type BusinessRoom = `business:${string}:operations`;

export type LogisticsOriginRoom = ReturnType<
  typeof REALTIME_ROOMS.logisticsOrigin
>;

export const BUSINESS_REALTIME_ROOMS = {
  operations: (businessId: string): BusinessRoom =>
    `business:${businessId}:operations`,
} as const;

export type RealtimeRoom =
  | DeliveryRoom
  | NodeRoom
  | CourierPrivateRoom
  | BusinessRoom;

export const REALTIME_PERMISSIONS = {
  DELIVERY_OPERATIONS_READ: 'delivery:operations:read',
} as const;

export interface RealtimeIdentity {
  userId: string;
  permissions: string[];
}
