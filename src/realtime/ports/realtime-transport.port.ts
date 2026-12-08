import { RealtimeEvent } from '../contracts/realtime-event.contract';
import { RealtimeRoom } from '../rooms/realtime-room.types';

export abstract class RealtimeTransport {
  abstract emitToRoom<TPayload, TEventType extends string = string>(
    room: RealtimeRoom,
    eventType: TEventType,
    event: RealtimeEvent<TPayload, TEventType>,
  ): boolean;

  abstract joinCourierNode(courierId: string, nodeId: string): boolean;

  abstract leaveCourierNode(courierId: string, nodeId: string): boolean;

  abstract moveCourierNode(
    courierId: string,
    previousNodeId: string | null,
    nextNodeId: string,
  ): boolean;
}
