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
        where: { id: stopId },
        select: {
          deliveryCompanyId: true,
          activeCourierId: true,
          status: true,
          command: {
            select: {
              id: true,
              logisticsOriginId: true,
            },
          },
        },
      }),

      this.prisma.courier.findUnique({
        where: { id: courierId },
        select: {
          fullName: true,
          courierNumber: true,
          phone: true,
          deliveryCompanyId: true,
          status: true,
          isAvailable: true,
        },
      }),
    ]);

    return {
      stop: stopRecord
        ? {
            id: stopId,
            deliveryCompanyId: stopRecord.deliveryCompanyId,
            activeCourierId: stopRecord.activeCourierId,
            status: stopRecord.status,
            logisticsOriginId: stopRecord.command.logisticsOriginId,
            commandId: stopRecord.command.id,
          }
        : null,
      courier: courierRecord
        ? {
            id: courierId,
            fullName: courierRecord.fullName,
            courierNumber: courierRecord.courierNumber,
            phone: courierRecord.phone,
            deliveryCompanyId: courierRecord.deliveryCompanyId,
            status: courierRecord.status,
            isAvailable: courierRecord.isAvailable,
          }
        : null,
    };
  }
  async getRealtimeContextByCommand(params: {
    commandId: string;
    stopId: string;
    deliveryCompanyId: string;
  }): Promise<CommandStopRealtimeContext | null> {
    const stop = await this.prisma.deliveryStop.findUnique({
      where: {
        id: params.stopId,
        commandId: params.commandId,
      },
      select: {
        status: true,
        activeCourierId: true,
        command: {
          select: {
            id: true,
            deliveryCompanyId: true,
            logisticsNodeId: true,
            logisticsOriginId: true,
          },
        },
      },
    });

    if (!stop) {
      return null;
    }

    const isStopAssigned = Boolean(
      stop.activeCourierId ||
        (stop.status &&
          stop.status !== 'PENDING' &&
          stop.status !== 'ACCEPTED'),
    );

    return {
      commandId: stop.command.id,
      nodeId: stop.command.logisticsNodeId ?? null,
      deliveryCompanyId: stop.command.deliveryCompanyId,
      isStopAssigned,
      assignedCourierId: stop.activeCourierId ?? null,
      logisticsOriginId: stop.command.logisticsOriginId,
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
