// src/notifications/notification.query.service.ts

import { Injectable } from '@nestjs/common';
import { Notification, NotificationEntityType } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class NotificationQueryService {
  constructor(private readonly prisma: PrismaService) {}

  // ===============================================
  // 1. MÉTODOS DE LECTURA (Consultas principales)
  // ===============================================

  async findByEntityRecipient(
    targetEntityId: string,
    targetEntityType: NotificationEntityType,
    isRead?: boolean,
    take: number = 20,
    skip: number = 0,
  ): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: {
        targetEntityId,
        targetEntityType,
        ...(isRead !== undefined && { isRead }),
      },
      orderBy: [{ priority: 'desc' }, { timestamp: 'desc' }],
      take: Number(take),
      skip: Number(skip),
    });
  }

  // ===============================================
  // 2. MÉTODOS EFICIENTES DE SINCRONIZACIÓN
  // ===============================================

  async findUnreadSinceTime(
    targetEntityId: string,
    targetEntityType: NotificationEntityType,
    syncTime: Date,
    take: number = 20,
  ): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: {
        targetEntityId,
        targetEntityType,
        isRead: false,
        timestamp: {
          gt: syncTime,
        },
      },
      orderBy: [{ priority: 'desc' }, { timestamp: 'desc' }],
      take: Number(take),
    });
  }

  async findUnread(
    targetEntityId: string,
    targetEntityType: NotificationEntityType,
    take: number = 20,
    skip: number = 0,
  ): Promise<Notification[]> {
    return this.prisma.notification.findMany({
      where: {
        targetEntityId,
        targetEntityType,
        isRead: false,
      },
      orderBy: [{ priority: 'desc' }, { timestamp: 'desc' }],
      take: Number(take),
      skip: Number(skip),
    });
  }

  async getUnreadCount(
    targetEntityId: string,
    targetEntityType: NotificationEntityType,
  ): Promise<number> {
    return this.prisma.notification.count({
      where: {
        targetEntityId,
        targetEntityType,
        isRead: false,
      },
    });
  }
}