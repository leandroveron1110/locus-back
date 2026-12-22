// src/notifications/notification.controller.ts

import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  BadRequestException,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Notification, NotificationEntityType } from '@prisma/client';
import { CreateNotificationDto } from '../dto/request/create-notification.dto';
import { Public } from 'src/auth/decorators/public.decorator';
import { NotificationCommandService } from '../service/notification.command.service';
import { NotificationQueryService } from '../service/notification.query.service';

const VALID_ENTITY_TYPES = new Set<string>(
  Object.values(NotificationEntityType),
);

function parseEntityType(raw?: string): NotificationEntityType {
  const normalized = raw?.trim().toUpperCase();
  if (!normalized || !VALID_ENTITY_TYPES.has(normalized)) {
    throw new BadRequestException(
      `entityType inválido. Valores permitidos: ${Array.from(VALID_ENTITY_TYPES).join(', ')}.`,
    );
  }
  return normalized as NotificationEntityType;
}

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  max?: number,
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed) || parsed < 0) return fallback;
  return max !== undefined ? Math.min(parsed, max) : parsed;
}

@Controller('notifications')
export class NotificationController {
  constructor(
    private readonly commandService: NotificationCommandService,
    private readonly queryService: NotificationQueryService,
  ) {}

  // ===============================================
  // 1. ENDPOINTS DE LECTURA (Queries)
  // ===============================================

  @Get()
  @HttpCode(HttpStatus.OK)
  @Public()
  async findByEntityRecipient(
    @Query('entityId') targetEntityId?: string,
    @Query('entityType') entityType?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
    @Query('isRead') isRead?: string,
  ): Promise<Notification[]> {
    if (!targetEntityId) {
      throw new BadRequestException('entityId es requerido.');
    }
    const parsedEntityType = parseEntityType(entityType);

    const parsedTake = parsePositiveInt(take, 20, 100);
    const parsedSkip = parsePositiveInt(skip, 0);

    let parsedIsRead: boolean | undefined;
    if (isRead !== undefined) {
      if (isRead !== 'true' && isRead !== 'false') {
        throw new BadRequestException('isRead debe ser "true" o "false".');
      }
      parsedIsRead = isRead === 'true';
    }

    return this.queryService.findByEntityRecipient(
      targetEntityId,
      parsedEntityType,
      parsedIsRead,
      parsedTake,
      parsedSkip,
    );
  }

  @Get('sync/unread')
  @HttpCode(HttpStatus.OK)
  @Public()
  async getNewUnreadSince(
    @Query('entityId') targetEntityId?: string,
    @Query('entityType') entityType?: string,
    @Query('syncTime') syncTime?: string,
    @Query('take') take?: string,
  ): Promise<Notification[]> {
    if (!targetEntityId) {
      throw new BadRequestException('entityId es requerido.');
    }
    const parsedEntityType = parseEntityType(entityType);
    const parsedTake = parsePositiveInt(take, 20, 100);

    if (!syncTime) {
      return this.queryService.findUnread(
        targetEntityId,
        parsedEntityType,
        parsedTake,
      );
    }

    const syncDate = new Date(syncTime);
    if (Number.isNaN(syncDate.getTime())) {
      throw new BadRequestException(
        'El parámetro syncTime debe ser una fecha/hora válida (ISO 8601).',
      );
    }

    return this.queryService.findUnreadSinceTime(
      targetEntityId,
      parsedEntityType,
      syncDate,
      parsedTake,
    );
  }

  @Get('count')
  @HttpCode(HttpStatus.OK)
  @Public()
  async getUnreadCount(
    @Query('entityId') targetEntityId?: string,
    @Query('entityType') entityType?: string,
  ): Promise<{ count: number }> {
    if (!targetEntityId) {
      throw new BadRequestException('entityId es requerido.');
    }
    const parsedEntityType = parseEntityType(entityType);
    const count = await this.queryService.getUnreadCount(
      targetEntityId,
      parsedEntityType,
    );
    return { count };
  }

  // ===============================================
  // 2. ENDPOINTS DE ACTUALIZACIÓN (Comandos)
  // ===============================================

  @Patch('mark-all-read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Public()
  async markAllAsRead(
    @Query('entityId') targetEntityId?: string,
    @Query('entityType') entityType?: string,
  ): Promise<void> {
    if (!targetEntityId) {
      throw new BadRequestException('entityId es requerido.');
    }
    const parsedEntityType = parseEntityType(entityType);
    await this.commandService.markAllAsRead(
      targetEntityId,
      parsedEntityType,
    );
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Public()
  async markOneAsRead(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<void> {
    await this.commandService.markAsRead(id);
  }

  // ===============================================
  // 3. ENDPOINT DE CREACIÓN
  // ===============================================

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Public()
  async createNotification(
    @Body() createNotificationDto: CreateNotificationDto,
  ): Promise<Notification> {
    return this.commandService.create(createNotificationDto, {
      dedupeWindowMinutes: createNotificationDto.dedupeKey ? 2 : undefined,
    });
  }
}