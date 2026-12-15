import { Injectable } from '@nestjs/common';
import { Prisma, DeliveryStopStatus, CourierStatus } from '@prisma/client';
import { CourierEligibilityModel } from 'src/cores/delivery-assignment-core/domain/models/courier-eligibility.model';
import { DeliveryStopAssignmentModel } from 'src/cores/delivery-assignment-core/domain/models/delivery-stop-assignment.model';
import {
  CommitDeliveryStopAssignmentInput,
  CommitDeliveryStopAssignmentResult,
  DeliveryAssignmentContext,
  DeliveryAssignmentRepositoryPort,
} from 'src/cores/delivery-assignment-core/public';
import { PrismaService } from 'src/prisma/prisma.service';
export interface CommandStopRealtimeContext {
  commandId: string;
  nodeId: string | null;
  deliveryCompanyId: string;
  isStopAssigned: boolean;
  assignedCourierId: string | null;
  logisticsOriginId: string | null;
}
@Injectable()
export class PrismaDeliveryAssignmentRepository
  implements DeliveryAssignmentRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Obtiene los datos mínimos que el Core necesita
   * para validar una asignación.
   *
   * No devuelve entidades Prisma al Core.
   * Transforma los registros a modelos de dominio.
   */
  async getAssignmentContext(
    stopId: string,
    courierId: string,
  ): Promise<DeliveryAssignmentContext> {
    const [stopRecord, courierRecord] = await Promise.all([
      this.prisma.deliveryStop.findUnique({
        where: {
          id: stopId,
        },
        select: {
          id: true,
          deliveryCompanyId: true,
          activeCourierId: true,
          status: true,
        },
      }),

      this.prisma.courier.findUnique({
        where: {
          id: courierId,
        },
        select: {
          id: true,
          deliveryCompanyId: true,
          status: true,
          isAvailable: true,
        },
      }),
    ]);

    const stop: DeliveryStopAssignmentModel | null = stopRecord
      ? {
          id: stopRecord.id,
          deliveryCompanyId: stopRecord.deliveryCompanyId,
          activeCourierId: stopRecord.activeCourierId,
          status: stopRecord.status,
        }
      : null;

    const courier: CourierEligibilityModel | null = courierRecord
      ? {
          id: courierRecord.id,
          deliveryCompanyId: courierRecord.deliveryCompanyId,
          status: courierRecord.status,
          isAvailable: courierRecord.isAvailable,
        }
      : null;

    return {
      stop,
      courier,
    };
  }

  async getRealtimeContextByCommand(params: {
    commandId: string;
    stopId: string;
    deliveryCompanyId: string;
  }): Promise<CommandStopRealtimeContext | null> {
    const command = await this.prisma.deliveryCommandV2.findFirst({
      where: {
        id: params.commandId,
        deliveryCompanyId: params.deliveryCompanyId,
      },
      select: {
        id: true,
        deliveryCompanyId: true,
        logisticsNodeId: true,
        logisticsOriginId: true,
        stops: {
          where: { id: params.stopId },
          take: 1,
          select: {
            id: true,
            status: true,
            activeCourierId: true,
          },
        },
      },
    });

    if (!command) {
      return null;
    }

    const targetStop = command.stops[0];
    const isStopAssigned = Boolean(
      targetStop?.activeCourierId ||
        (targetStop?.status &&
          targetStop.status !== 'PENDING' &&
          targetStop.status !== 'ACCEPTED'),
    );

    return {
      commandId: command.id,
      nodeId: command.logisticsNodeId ?? null,
      deliveryCompanyId: command.deliveryCompanyId,
      isStopAssigned,
      assignedCourierId: targetStop?.activeCourierId ?? null,
      logisticsOriginId: command.logisticsOriginId
    };
  }
  /**
   * Persiste la asignación de manera atómica.
   *
   * La transacción:
   * 1. Vuelve a comprobar Stop y Courier.
   * 2. Comprueba la empresa.
   * 3. Reserva la Stop mediante una actualización condicional.
   * 4. Crea el registro histórico StopAssignment.
   *
   * Si falla cualquiera de las operaciones, se revierte todo.
   */
  async commitAssignment(
    input: CommitDeliveryStopAssignmentInput,
  ): Promise<CommitDeliveryStopAssignmentResult> {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // 1. Bloquear el registro del cadete.
          // Serializa las asignaciones concurrentes del mismo cadete.
          const couriers = await tx.$queryRaw<
            {
              id: string;
              deliveryCompanyId: string;
              status: CourierStatus;
              isAvailable: boolean;
            }[]
          >`
          SELECT
            id,
            "deliveryCompanyId",
            status,
            "isAvailable"
          FROM "Courier"
          WHERE id = ${input.courierId}
          FOR UPDATE
        `;

          const courier = couriers[0];

          if (!courier) {
            return {
              success: false,
              reason: 'COURIER_CHANGED',
            };
          }

          if (courier.deliveryCompanyId !== input.deliveryCompanyId) {
            return {
              success: false,
              reason: 'COMPANY_MISMATCH',
            };
          }

          if (courier.status !== CourierStatus.ACTIVE || !courier.isAvailable) {
            return {
              success: false,
              reason: 'COURIER_CHANGED',
            };
          }

          // 2. Reservar la Stop mediante actualización condicional.
          // Aunque dos cadetes intenten tomarla, solamente uno podrá hacerlo.
          const updated = await tx.deliveryStop.updateMany({
            where: {
              id: input.stopId,
              deliveryCompanyId: input.deliveryCompanyId,
              status: {
                in: [DeliveryStopStatus.PENDING, DeliveryStopStatus.ACCEPTED],
              },
              activeCourierId: null,
            },
            data: {
              activeCourierId: input.courierId,
              status: DeliveryStopStatus.ASSIGNED,
            },
          });

          if (updated.count !== 1) {
            return {
              success: false,
              reason: 'STOP_CHANGED',
            };
          }

          // 3. Registrar el historial dentro de la misma transacción.
          const assignment = await tx.stopAssignment.create({
            data: {
              stopId: input.stopId,
              courierId: input.courierId,
              status: 'ASSIGNED',
              assignedByType: input.assignedByType,
              assignedById: input.assignedById,
            },
            select: {
              id: true,
              assignedAt: true,
            },
          });

          return {
            success: true,
            assignmentId: assignment.id,
            assignedAt: assignment.assignedAt,
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
          maxWait: 5000,
          timeout: 10000,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        return {
          success: false,
          reason: 'STOP_CHANGED',
        };
      }

      throw error;
    }
  }
}
