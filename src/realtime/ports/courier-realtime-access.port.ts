export interface CourierRealtimeAccess {
  id: string;
  status: string;
  isAvailable: boolean;
  currentNodeId: string | null;
}

export abstract class CourierRealtimeAccessPort {
  abstract findById(
    courierId: string,
  ): Promise<CourierRealtimeAccess | null>;
}