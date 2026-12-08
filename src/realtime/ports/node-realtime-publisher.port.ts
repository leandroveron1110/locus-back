export interface NodeRealtimePublisherPort {
  emitToNode<TPayload>(
    nodeId: string,
    eventName: string,
    payload: TPayload,
  ): boolean;

  emitToCourier<TPayload>(
    courierId: string,
    eventName: string,
    payload: TPayload,
  ): boolean;

  joinCourierNode(courierId: string, nodeId: string): Promise<void>;

  leaveCourierNode(courierId: string, nodeId: string): Promise<void>;

  moveCourierNode(
    courierId: string,
    previousNodeId: string | null,
    nextNodeId: string,
  ): Promise<void>;
}
