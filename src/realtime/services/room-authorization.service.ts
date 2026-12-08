import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Socket } from 'socket.io';

import {
  REALTIME_ROOMS,
  RealtimeIdentity,
  RealtimeRoom,
} from '../rooms/realtime-room.types';

interface RealtimeJwtPayload {
  sub?: string;
  permissions?: string[];
}

@Injectable()
export class RoomAuthorizationService {
  constructor(private readonly jwtService: JwtService) {}

  async authenticate(client: Socket): Promise<RealtimeIdentity> {
    const token = this.extractToken(client);

    if (!token) {
      throw new Error('Token no proporcionado');
    }

    const payload =
      await this.jwtService.verifyAsync<RealtimeJwtPayload>(token);

    if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
      throw new Error('Identidad inválida');
    }

    const identity: RealtimeIdentity = {
      userId: payload.sub,
      permissions: Array.isArray(payload.permissions)
        ? payload.permissions
        : [],
    };

    client.data.realtimeIdentity = identity;

    return identity;
  }

  getIdentity(client: Socket): RealtimeIdentity | null {
    return (
      (client.data.realtimeIdentity as RealtimeIdentity | undefined) ?? null
    );
  }

  canJoinRoom(client: Socket, room: RealtimeRoom): boolean {
    const identity = this.getIdentity(client);

    if (!identity) {
      return false;
    }

    if (room.startsWith('node:')) {
      return true;
    }

    if (room === REALTIME_ROOMS.DELIVERY_OPERATIONS) {
      return true;
    }

    if (room.startsWith('business:')) {
      return true;
    }

    return false;
  }

  private extractToken(client: Socket): string | null {
    const authToken = client.handshake.auth?.token;

    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    const authorization = client.handshake.headers.authorization;

    if (typeof authorization === 'string') {
      const [scheme, token] = authorization.split(' ');

      if (scheme?.toLowerCase() === 'bearer' && token) {
        return token;
      }
    }

    return null;
  }
}
