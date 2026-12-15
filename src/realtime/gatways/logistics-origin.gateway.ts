
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';

import { Logger } from '@nestjs/common';
import { Namespace, Socket } from 'socket.io';

import { RoomAuthorizationService } from '../services/room-authorization.service';

import {
  REALTIME_ROOMS,
  LogisticsOriginRoom,
} from '../rooms/realtime-room.types';

import {
  DeliveryEventType,
  LogisticsOriginEventType,
  LogisticsOriginRealtimePublisher,
} from '../contracts/realtime-event.contract';

// =====================================================
// PAYLOADS
// =====================================================

interface JoinLogisticsOriginPayload {
  logisticsOriginId: string;
}

export interface LogisticsOriginRoomTransitionResult {
  success: boolean;
  logisticsOriginId?: string;
  previousLogisticsOriginId?: string | null;
  room?: LogisticsOriginRoom;
  message?: string;
}

// =====================================================
// CORS
// =====================================================

const allowedOrigins = (process.env.REALTIME_CORS_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// =====================================================
// GATEWAY
// =====================================================

@WebSocketGateway({
  namespace: '/ws/logistics-origin',
  cors: {
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  },
})
export class LogisticsOriginGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    LogisticsOriginRealtimePublisher
{
  @WebSocketServer()
  private namespace!: Namespace;

  private readonly logger = new Logger(LogisticsOriginGateway.name);

  constructor(
    private readonly roomAuthorizationService: RoomAuthorizationService,
  ) {}

  // =====================================================
  // INITIALIZATION
  // =====================================================

  afterInit(namespace: Namespace): void {
    this.namespace = namespace;

    namespace.use((client, next) => {
      this.roomAuthorizationService
        .authenticate(client)
        .then(() => next())
        .catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : 'Error de autenticación';

          this.logger.warn(
            `Conexión rechazada: ${client.id} - ${message}`,
          );

          next(new Error('Unauthorized'));
        });
    });

    this.logger.log('Gateway inicializado en /ws/logistics-origin');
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
        identity?.userId ?? 'desconocido'
      }`,
    );
  }

  // =====================================================
  // LOGISTICS ORIGIN ROOMS
  // =====================================================

  @SubscribeMessage('room:join')
  async handleJoinLogisticsOrigin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: JoinLogisticsOriginPayload,
  ): Promise<LogisticsOriginRoomTransitionResult> {
    const identity = this.roomAuthorizationService.getIdentity(client);

    if (!identity) {
      client.disconnect(true);

      return {
        success: false,
        message: 'Identidad no autenticada',
      };
    }

    const logisticsOriginId = payload?.logisticsOriginId?.trim();

    if (!logisticsOriginId) {
      return {
        success: false,
        message: 'logisticsOriginId inválido',
      };
    }

    const targetRoom = REALTIME_ROOMS.logisticsOrigin(logisticsOriginId);

    const existingRooms = [...client.rooms].filter((room) =>
      room.startsWith('logistics-origin:'),
    );

    const previousRoom = existingRooms[0] ?? null;

    const previousLogisticsOriginId = previousRoom
      ? previousRoom.replace(/^logistics-origin:(.*):operations$/, '$1')
      : null;

    // Ya está conectado al origen solicitado.
    if (existingRooms.length === 1 && existingRooms[0] === targetRoom) {
      return {
        success: true,
        logisticsOriginId,
        previousLogisticsOriginId,
        room: targetRoom,
      };
    }

    try {
      // Salir de los orígenes anteriores.
      for (const room of existingRooms) {
        await client.leave(room);
      }

      // Ingresar al nuevo origen.
      await client.join(targetRoom);

      client.emit('room:changed', {
        logisticsOriginId,
        previousLogisticsOriginId,
        room: targetRoom,
      });

      this.logger.log(
        `Socket ${client.id}: ${
          previousLogisticsOriginId ?? 'sin origen'
        } -> ${logisticsOriginId}`,
      );

      return {
        success: true,
        logisticsOriginId,
        previousLogisticsOriginId,
        room: targetRoom,
      };
    } catch (error) {
      // Limpiar el destino.
      await client.leave(targetRoom);

      // Restaurar las salas anteriores.
      for (const room of existingRooms) {
        await client.join(room);
      }

      this.logger.error(
        `Error cambiando socket ${client.id} al origen ${logisticsOriginId}`,
        error instanceof Error ? error.stack : undefined,
      );

      return {
        success: false,
        logisticsOriginId,
        previousLogisticsOriginId,
        message: 'No se pudo cambiar de origen logístico',
      };
    }
  }

  // =====================================================
  // LEAVE ROOM
  // =====================================================

  @SubscribeMessage('room:leave')
  async handleLeaveLogisticsOrigin(
    @ConnectedSocket() client: Socket,
  ): Promise<{
    success: boolean;
    previousLogisticsOriginId?: string | null;
  }> {
    const existingRooms = [...client.rooms].filter((room) =>
      room.startsWith('logistics-origin:'),
    );

    const previousRoom = existingRooms[0] ?? null;

    const previousLogisticsOriginId = previousRoom
      ? previousRoom.replace(/^logistics-origin:(.*):operations$/, '$1')
      : null;

    for (const room of existingRooms) {
      await client.leave(room);
    }

    if (previousLogisticsOriginId) {
      client.emit('room:left', {
        logisticsOriginId: previousLogisticsOriginId,
      });
    }

    return {
      success: true,
      previousLogisticsOriginId,
    };
  }

  // =====================================================
  // LOGISTICS ORIGIN EVENT PUBLISHING
  // =====================================================

  /**
   * Publica un evento a todos los sockets asociados
   * a un origen logístico.
   *
   * El Gateway no interpreta el payload.
   */
  emitToLogisticsOrigin<TPayload>(
    logisticsOriginId: string,
    eventName: DeliveryEventType | LogisticsOriginEventType,
    payload: TPayload,
  ): boolean {
    const namespace = this.getNamespace();

    if (!namespace) {
      this.logger.error(
        'No se puede emitir: namespace /ws/logistics-origin no disponible',
      );

      return false;
    }

    const room = REALTIME_ROOMS.logisticsOrigin(logisticsOriginId);

    const socketsCount = namespace.adapter.rooms.get(room)?.size ?? 0;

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
