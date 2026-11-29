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
          // 1 y 2. Consultar Stop y Courier en paralelo dentro de la tx
          const [stop, courier] = await Promise.all([
            tx.deliveryStop.findUnique({
              where: { id: input.stopId },
              select: {
                id: true,
                deliveryCompanyId: true,
                activeCourierId: true,
                status: true,
              },
            }),
            tx.courier.findUnique({
              where: { id: input.courierId },
              select: {
                id: true,
                deliveryCompanyId: true,
                status: true,
                isAvailable: true,
              },
            }),
          ]);

          if (!stop) {
            return {
              success: false,
              reason: 'STOP_CHANGED',
            };
          }

          if (stop.deliveryCompanyId !== input.deliveryCompanyId) {
            return {
              success: false,
              reason: 'COMPANY_MISMATCH',
            };
          }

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

          // 3. Reserva atómica condicional de la Stop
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

          // 4. Registrar historial de asignación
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
