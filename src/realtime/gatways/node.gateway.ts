import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";

import { Logger, Optional } from "@nestjs/common";
import { Namespace, Socket } from "socket.io";

import { RoomAuthorizationService } from "../services/room-authorization.service";
import { NodeAccessPolicyPort } from "../ports/node-access-policy.port";

import {
  REALTIME_ROOMS,
  NodeRoom,
} from "../rooms/realtime-room.types";

import {
  DeliveryEventType,
  NodeRealtimePublisher,
} from "../contracts/realtime-event.contract";

interface JoinNodePayload {
  nodeId: string;
}

export interface NodeRoomTransitionResult {
  success: boolean;
  nodeId?: string;
  previousNodeId?: string | null;
  room?: NodeRoom;
  message?: string;
}

const allowedOrigins = (process.env.REALTIME_CORS_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

@WebSocketGateway({
  namespace: "/ws/node",
  cors: {
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  },
})
export class NodeGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    NodeRealtimePublisher
{
  @WebSocketServer()
  private namespace!: Namespace;

  private readonly logger = new Logger(NodeGateway.name);

  constructor(
    private readonly roomAuthorizationService: RoomAuthorizationService,

    @Optional()
    private readonly nodeAccessPolicy?: NodeAccessPolicyPort,
  ) {}

  // =====================================================
  // INITIALIZATION
  // =====================================================

  afterInit(namespace: Namespace): void {
    this.namespace = namespace;

    namespace.use((client, next) => {
      this.roomAuthorizationService
        .authenticate(client)
        .then(async (identity) => {
          if (this.nodeAccessPolicy) {
            const allowed = await this.nodeAccessPolicy.canConnect(
              identity.userId,
            );

            if (!allowed) {
              throw new Error("Acceso denegado a /ws/node");
            }
          }

          next();
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error
              ? error.message
              : "Error de autenticación";

          this.logger.warn(
            `Conexión rechazada: ${client.id} - ${message}`,
          );

          next(new Error("Unauthorized"));
        });
    });

    this.logger.log("Gateway inicializado en /ws/node");
  }

  // =====================================================
  // CONNECTION
  // =====================================================

  async handleConnection(client: Socket): Promise<void> {
    const identity = this.roomAuthorizationService.getIdentity(client);

    if (!identity) {
      client.disconnect(true);
      return;
    }

    this.logger.log(
      `Conectado: ${client.id} | Usuario: ${identity.userId}`,
    );
  }

  handleDisconnect(client: Socket): void {
    const identity = this.roomAuthorizationService.getIdentity(client);

    this.logger.log(
      `Desconectado: ${client.id} | Usuario: ${
        identity?.userId ?? "desconocido"
      }`,
    );
  }

  // =====================================================
  // NODE ROOMS
  // =====================================================

  @SubscribeMessage("room:join")
  async handleJoinNode(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinNodePayload,
  ): Promise<NodeRoomTransitionResult> {
    const identity = this.roomAuthorizationService.getIdentity(client);

    if (!identity) {
      client.disconnect(true);

      return {
        success: false,
        message: "Identidad no autenticada",
      };
    }

    const nodeId = payload?.nodeId?.trim();

    if (!nodeId) {
      return {
        success: false,
        message: "nodeId inválido",
      };
    }

    // Validar que el usuario pueda ingresar al nodo solicitado.
    if (this.nodeAccessPolicy) {
      const allowed = await this.nodeAccessPolicy.canJoinNode(
        identity.userId,
        nodeId,
      );

      if (!allowed) {
        return {
          success: false,
          message: "No autorizado para ingresar al nodo",
        };
      }
    }

    const targetRoom = REALTIME_ROOMS.node(nodeId);

    const existingNodeRooms = [...client.rooms].filter((room) =>
      room.startsWith("node:"),
    );

    const previousNodeId =
      existingNodeRooms[0]?.replace(/^node:/, "") ?? null;

    // Ya está conectado al nodo solicitado.
    if (
      existingNodeRooms.length === 1 &&
      existingNodeRooms[0] === targetRoom
    ) {
      return {
        success: true,
        nodeId,
        previousNodeId,
        room: targetRoom,
      };
    }

    try {
      // Salir de los nodos anteriores.
      for (const previousRoom of existingNodeRooms) {
        await client.leave(previousRoom);
      }

      // Ingresar al nuevo nodo.
      await client.join(targetRoom);

      client.emit("room:changed", {
        nodeId,
        previousNodeId,
        room: targetRoom,
      });

      this.logger.log(
        `Socket ${client.id}: ${
          previousNodeId ?? "sin nodo"
        } -> ${nodeId}`,
      );

      return {
        success: true,
        nodeId,
        previousNodeId,
        room: targetRoom,
      };
    } catch (error) {
      // Limpiar el destino por si la operación quedó parcialmente aplicada.
      await client.leave(targetRoom);

      // Restaurar las rooms anteriores para no dejar al socket sin nodo.
      for (const previousRoom of existingNodeRooms) {
        await client.join(previousRoom);
      }

      this.logger.error(
        `Error cambiando socket ${client.id} al nodo ${nodeId}`,
        error instanceof Error ? error.stack : undefined,
      );

      return {
        success: false,
        nodeId,
        previousNodeId,
        message: "No se pudo cambiar de nodo",
      };
    }
  }

  @SubscribeMessage("room:leave")
  async handleLeaveNode(
    @ConnectedSocket() client: Socket,
  ): Promise<{
    success: boolean;
    previousNodeId?: string | null;
  }> {
    const existingNodeRooms = [...client.rooms].filter((room) =>
      room.startsWith("node:"),
    );

    const previousNodeId =
      existingNodeRooms[0]?.replace(/^node:/, "") ?? null;

    for (const room of existingNodeRooms) {
      await client.leave(room);
    }

    if (previousNodeId) {
      client.emit("room:left", {
        nodeId: previousNodeId,
      });
    }

    return {
      success: true,
      previousNodeId,
    };
  }

  // =====================================================
  // COURIER NODE MANAGEMENT
  // =====================================================

  /**
   * Incorpora todos los sockets del cadete a la room de un nodo.
   *
   * Se utiliza cuando el cambio de nodo se realiza desde el backend,
   * por ejemplo, al actualizar la ubicación operativa del cadete.
   */
  async joinCourierNode(
    courierId: string,
    nodeId: string,
  ): Promise<boolean> {
    const namespace = this.getNamespace();

    if (!namespace) {
      return false;
    }

    const courierRoom = REALTIME_ROOMS.courier(courierId);
    const nodeRoom = REALTIME_ROOMS.node(nodeId);

    try {
      await namespace.in(courierRoom).socketsJoin(nodeRoom);

      this.logger.debug(
        `Cadete ${courierId} ingresó a ${nodeRoom}`,
      );

      return true;
    } catch (error) {
      this.logger.error(
        `Error incorporando cadete ${courierId} al nodo ${nodeId}`,
        error instanceof Error ? error.stack : undefined,
      );

      return false;
    }
  }

  /**
   * Quita todos los sockets del cadete de la room de un nodo.
   */
  async leaveCourierNode(
    courierId: string,
    nodeId: string,
  ): Promise<boolean> {
    const namespace = this.getNamespace();

    if (!namespace) {
      return false;
    }

    const courierRoom = REALTIME_ROOMS.courier(courierId);
    const nodeRoom = REALTIME_ROOMS.node(nodeId);

    try {
      await namespace.in(courierRoom).socketsLeave(nodeRoom);

      this.logger.debug(
        `Cadete ${courierId} salió de ${nodeRoom}`,
      );

      return true;
    } catch (error) {
      this.logger.error(
        `Error quitando cadete ${courierId} del nodo ${nodeId}`,
        error instanceof Error ? error.stack : undefined,
      );

      return false;
    }
  }

  /**
   * Mueve todos los sockets de un cadete de un nodo a otro.
   */
  async moveCourierNode(
    courierId: string,
    previousNodeId: string | null,
    nextNodeId: string,
  ): Promise<boolean> {
    const namespace = this.getNamespace();

    if (!namespace) {
      return false;
    }

    if (previousNodeId === nextNodeId) {
      return true;
    }

    const courierRoom = REALTIME_ROOMS.courier(courierId);

    const previousRoom = previousNodeId
      ? REALTIME_ROOMS.node(previousNodeId)
      : null;

    const nextRoom = REALTIME_ROOMS.node(nextNodeId);

    try {
      // Primero se incorpora al nuevo nodo.
      await namespace
        .in(courierRoom)
        .socketsJoin(nextRoom);

      // Después abandona el nodo anterior.
      if (previousRoom) {
        await namespace
          .in(courierRoom)
          .socketsLeave(previousRoom);
      }

      this.logger.log(
        `Cadete ${courierId}: ${
          previousNodeId ?? "sin nodo"
        } -> ${nextNodeId}`,
      );

      return true;
    } catch (error) {
      // Si falla el movimiento, se evita dejarlo suscrito al destino.
      await namespace
        .in(courierRoom)
        .socketsLeave(nextRoom);

      this.logger.error(
        `Error moviendo cadete ${courierId}`,
        error instanceof Error ? error.stack : undefined,
      );

      return false;
    }
  }

  // =====================================================
  // NODE EVENT PUBLISHING
  // =====================================================

  /**
   * Publica un evento a todos los sockets suscritos a un nodo.
   *
   * El gateway no interpreta el payload.
   * El servicio que invoca este método decide qué información enviar.
   */
  emitToNode<TPayload>(
    nodeId: string,
    eventName: DeliveryEventType,
    payload: TPayload,
  ): boolean {
    const namespace = this.getNamespace();

    if (!namespace) {
      this.logger.error(
        "No se puede emitir: namespace /ws/node no disponible",
      );

      return false;
    }

    const room = REALTIME_ROOMS.node(nodeId);

    const socketsCount =
      namespace.adapter.rooms.get(room)?.size ?? 0;

    namespace.to(room).emit(eventName, payload);

    this.logger.log(
      `Evento emitido | ${eventName} | ${room} | Destinatarios: ${socketsCount}`,
    );

    return true;
  }

  /**
   * Publica un evento a todos los sockets asociados a un cadete.
   *
   * El nombre y el contenido del evento son responsabilidad
   * del servicio que realiza la publicación.
   */
  emitToCourier<TPayload>(
    courierId: string,
    eventName: string,
    payload: TPayload,
  ): boolean {
    const namespace = this.getNamespace();

    if (!namespace) {
      this.logger.error(
        "No se puede emitir: namespace /ws/node no disponible",
      );

      return false;
    }

    const room = REALTIME_ROOMS.courier(courierId);

    const socketsCount =
      namespace.adapter.rooms.get(room)?.size ?? 0;

    namespace.to(room).emit(eventName, payload);

    this.logger.log(
      `Evento emitido | ${eventName} | ${room} | Destinatarios: ${socketsCount}`,
    );

    return true;
  }

  // =====================================================
  // NAMESPACE
  // =====================================================

  getNamespace(): Namespace | null {
    return this.namespace ?? null;
  }
}