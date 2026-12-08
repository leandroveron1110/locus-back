// import { Injectable, Logger, Optional } from "@nestjs/common";
// import { Namespace } from "socket.io";

// import { RealtimeTransport } from "../ports/realtime-transport.port";
// import { RealtimeEvent } from "../contracts/realtime-event.contract";
// import { REALTIME_ROOMS, RealtimeRoom } from "../rooms/realtime-room.types";
// import { EventGateway } from "../gatways/event.gateway";
// import { NodeGateway } from "../gatways/node.gateway";
// import { BusinessGateway } from "../gatways/business.gateway";

// @Injectable()
// export class SocketIoRealtimeTransport extends RealtimeTransport {
//   private readonly logger = new Logger(SocketIoRealtimeTransport.name);

//   constructor(
//     private readonly eventGateway: EventGateway,
//     @Optional()
//     private readonly nodeGateway?: NodeGateway,
//     @Optional()
//     private readonly businessGateway?: BusinessGateway,
//   ) {
//     super();
//   }

//   emitToRoom<TPayload, TEventType extends string = string>(
//     room: RealtimeRoom,
//     eventType: TEventType,
//     event: RealtimeEvent<TPayload, TEventType>,
//   ): boolean {
//     const namespace = this.resolveNamespaceForRoom(room);

//     if (!namespace) {
//       this.logger.error(`Namespace no disponible para la sala ${room}`);
//       return false;
//     }

//     namespace.to(room).emit(eventType, event);

//     this.logger.debug(
//       `Evento ${eventType} publicado en ${namespace.name} -> ${room}`,
//     );

//     return true;
//   }

//   joinCourierNode(courierId: string, nodeId: string): boolean {
//     const namespace = this.getNodeOrEventNamespace();

//     if (!namespace) {
//       return false;
//     }

//     const courierRoom = REALTIME_ROOMS.courier(courierId);
//     const nodeRoom = REALTIME_ROOMS.node(nodeId);

//     namespace.in(courierRoom).socketsJoin(nodeRoom);

//     this.logger.debug(`Room ${courierRoom} unida a ${nodeRoom}`);
//     return true;
//   }

//   leaveCourierNode(courierId: string, nodeId: string): boolean {
//     const namespace = this.getNodeOrEventNamespace();

//     if (!namespace) {
//       return false;
//     }

//     const courierRoom = REALTIME_ROOMS.courier(courierId);
//     const nodeRoom = REALTIME_ROOMS.node(nodeId);

//     namespace.in(courierRoom).socketsLeave(nodeRoom);

//     this.logger.debug(`Room ${courierRoom} removida de ${nodeRoom}`);
//     return true;
//   }

//   moveCourierNode(
//     courierId: string,
//     previousNodeId: string | null,
//     nextNodeId: string,
//   ): boolean {
//     const namespace = this.getNodeOrEventNamespace();

//     if (!namespace) {
//       return false;
//     }

//     if (previousNodeId === nextNodeId) {
//       return true;
//     }

//     const courierRoom = REALTIME_ROOMS.courier(courierId);

//     if (previousNodeId) {
//       namespace.in(courierRoom).socketsLeave(REALTIME_ROOMS.node(previousNodeId));
//     }

//     namespace.in(courierRoom).socketsJoin(REALTIME_ROOMS.node(nextNodeId));

//     this.logger.debug(
//       `Movimiento de room ${courierRoom}: ${previousNodeId ?? "sin nodo"} -> ${nextNodeId}`,
//     );

//     return true;
//   }

// }