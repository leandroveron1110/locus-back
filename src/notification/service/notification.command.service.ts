// src/notifications/notification.command.service.ts

import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  Notification,
  NotificationEntityType,
  Prisma,
} from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateNotificationDto } from '../dto/request/create-notification.dto';

@Injectable()
export class NotificationCommandService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // ===============================================
  // 1. MÉTODOS DE ESCRITURA (Creación y Emisión de Evento)
  // ===============================================

  async create(
    dto: CreateNotificationDto,
    options?: { dedupeWindowMinutes?: number },
  ): Promise<Notification> {
    // Anti-spam opcional: si viene dedupeKey y ya existe una reciente, la devolvemos sin duplicar
    if (dto.dedupeKey && options?.dedupeWindowMinutes) {
      const since = new Date(
        Date.now() - options.dedupeWindowMinutes * 60_000,
      );
      const existing = await this.prisma.notification.findFirst({
        where: {
          dedupeKey: dto.dedupeKey,
          timestamp: { gte: since },
        },
        orderBy: { timestamp: 'desc' },
      });

      if (existing) {
        return existing;
      }
    }

    const notification = await this.prisma.notification.create({
      data: {
        category: dto.category,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        link: dto.link,
        priority: dto.priority ?? 'MEDIUM',
        targetEntityId: dto.targetEntityId,
        targetEntityType: dto.targetEntityType,
        sourceEntityId: dto.sourceEntityId,
        sourceEntityType: dto.sourceEntityType,
        metadata: (dto.metadata as Prisma.InputJsonValue) ?? undefined,
        dedupeKey: dto.dedupeKey,
      },
    });

    this.eventEmitter.emit('notification.created', notification);

    return notification;
  }

  // ===============================================
  // 2. MÉTODOS DE ACTUALIZACIÓN
  // ===============================================

  async markAsRead(id: string): Promise<Notification> {
    try {
      return await this.prisma.notification.update({
        where: { id },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `No se puede marcar como leída. Notificación con ID ${id} no encontrada.`,
        );
      }
      throw error;
    }
  }

  async markAllAsRead(
    targetEntityId: string,
    targetEntityType: NotificationEntityType,
  ) {
    return this.prisma.notification.updateMany({
      where: {
        targetEntityId,
        targetEntityType,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }
}