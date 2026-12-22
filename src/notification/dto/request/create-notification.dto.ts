// src/notifications/dto/request/create-notification.dto.ts

import {
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  NotificationCategory,
  NotificationEntityType,
  NotificationPriority,
} from '@prisma/client';

export class CreateNotificationDto {
  @IsEnum(NotificationCategory)
  category!: NotificationCategory;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  type!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(140)
  title!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  message!: string;

  // Destino (ej. DELIVERY_BASE, BUSINESS, LOGISTICS_ORIGIN, COURIER, USER)
  @IsUUID('4', { message: 'targetEntityId debe ser un UUID válido.' })
  @IsNotEmpty()
  targetEntityId!: string;

  @IsEnum(NotificationEntityType)
  @IsNotEmpty()
  targetEntityType!: NotificationEntityType;

  // Origen opcional (ej. qué local disparó la demora)
  @IsOptional()
  @IsUUID('4', { message: 'sourceEntityId debe ser un UUID válido.' })
  sourceEntityId?: string;

  @IsOptional()
  @IsEnum(NotificationEntityType)
  sourceEntityType?: NotificationEntityType;

  // Datos extra del dominio (stopId, commandId, courierNumber, elapsedMinutes...)
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  // Clave anti-duplicados (ej. "delay:stopId:originId")
  @IsOptional()
  @IsString()
  @MaxLength(160)
  dedupeKey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  link?: string;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;
}