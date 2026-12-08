
import { Injectable, Logger } from "@nestjs/common";

import { EventGateway } from "../gatways/event.gateway";
import { BusinessGateway } from "../gatways/business.gateway";

import { RealtimeTransport } from "../ports/realtime-transport.port";

import {
  RealtimeEvent,
  } from "../contracts/realtime-event.contract";

import {
  REALTIME_ROOMS,
  RealtimeRoom,
} from "../rooms/realtime-room.types";

@Injectable()
export class SocketIoRealtimeTransport extends RealtimeTransport {
  private readonly logger = new Logger(
    SocketIoRealtimeTransport.name,
  );

  constructor(
    private readonly eventGateway: EventGateway,
    private readonly businessGateway: BusinessGateway,
  ) {
    super();
  }

  emitToRoom<T>(
    room: RealtimeRoom,
    eventType: string,
    event: RealtimeEvent<T>,
  ): boolean {
    const namespace = room.startsWith("business:")
      ? this.businessGateway.getNamespace()
      : this.eventGateway.getNamespace();

    if (!namespace) {
      this.logger.error(
        `Namespace no disponible para la sala ${room}`,
      );

      return false;
    }

    namespace.to(room).emit(eventType, event);

    this.logger.debug(
      `Evento ${eventType} publicado en ${namespace.name} → ${room}`,
    );

    return true;
  }

  joinCourierNode(
    courierId: string,
    nodeId: string,
  ): boolean {
    const namespace = this.eventGateway.getNamespace();

    if (!namespace) {
      return false;
    }

    const courierRoom = REALTIME_ROOMS.courier(courierId);
    const nodeRoom = REALTIME_ROOMS.node(nodeId);

    namespace.in(courierRoom).socketsJoin(nodeRoom);

    this.logger.debug(
      `Cadete ${courierId} ingresó al nodo ${nodeId}`,
    );

    return true;
  }

  leaveCourierNode(
    courierId: string,
    nodeId: string,
  ): boolean {
    const namespace = this.eventGateway.getNamespace();

    if (!namespace) {
      return false;
    }

    const courierRoom = REALTIME_ROOMS.courier(courierId);
    const nodeRoom = REALTIME_ROOMS.node(nodeId);

    namespace.in(courierRoom).socketsLeave(nodeRoom);

    this.logger.debug(
      `Cadete ${courierId} salió del nodo ${nodeId}`,
    );

    return true;
  }

  moveCourierNode(
    courierId: string,
    previousNodeId: string | null,
    nextNodeId: string,
  ): boolean {
    const namespace = this.eventGateway.getNamespace();

    if (!namespace) {
      return false;
    }

    const courierRoom = REALTIME_ROOMS.courier(courierId);

    if (previousNodeId === nextNodeId) {
      return true;
    }

    if (previousNodeId) {
      const previousRoom = REALTIME_ROOMS.node(previousNodeId);

      namespace.in(courierRoom).socketsLeave(previousRoom);
    }

    const nextRoom = REALTIME_ROOMS.node(nextNodeId);

    namespace.in(courierRoom).socketsJoin(nextRoom);

    this.logger.debug(
      `Cadete ${courierId}: ${previousNodeId ?? "sin nodo"} → ${nextNodeId}`,
    );

    return true;
  }
}
