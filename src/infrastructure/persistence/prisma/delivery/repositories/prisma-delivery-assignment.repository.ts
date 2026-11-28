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
          // --------------------------------------------------
          // 1. Volver a consultar la Stop dentro de la transacción
          // --------------------------------------------------

          const stop = await tx.deliveryStop.findUnique({
            where: {
              id: input.stopId,
            },
            select: {
              id: true,
              deliveryCompanyId: true,
              activeCourierId: true,
              status: true,
            },
          });

          if (!stop) {
            return {
              success: false,
              reason: 'STOP_CHANGED',
            };
          }

          if (stop.deliveryCompanyId !== input.deliveryCompanyId) {
            console.log("stop", stop.deliveryCompanyId !== input.deliveryCompanyId)
            return {
              success: false,
              reason: 'COMPANY_MISMATCH',
            };
          }

          // --------------------------------------------------
          // 2. Volver a comprobar el Courier
          // --------------------------------------------------

          const courier = await tx.courier.findUnique({
            where: {
              id: input.courierId,
            },
            select: {
              id: true,
              deliveryCompanyId: true,
              status: true,
              isAvailable: true,
            },
          });

          if (!courier) {
            return {
              success: false,
              reason: 'COURIER_CHANGED',
            };
          }

          if (courier.deliveryCompanyId !== input.deliveryCompanyId) {
            console.log("courier", courier.deliveryCompanyId !== input.deliveryCompanyId)
            return {
              success: false,
              reason: 'COMPANY_MISMATCH',
            };
          }

          // Si el cadete dejó de estar habilitado entre
          // la validación del Core y esta transacción.
          if (courier.status !== CourierStatus.ACTIVE || !courier.isAvailable) {
            return {
              success: false,
              reason: 'COURIER_CHANGED',
            };
          }

          // --------------------------------------------------
          // 3. Intentar reservar la Stop
          // --------------------------------------------------

          const updated = await tx.deliveryStop.updateMany({
            where: {
              id: input.stopId,
              deliveryCompanyId: input.deliveryCompanyId,
              status: {
                in: [DeliveryStopStatus.PENDING, DeliveryStopStatus.ACCEPTED]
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

          // --------------------------------------------------
          // 4. Crear el historial de asignación
          // --------------------------------------------------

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

          // --------------------------------------------------
          // 5. Resultado
          // --------------------------------------------------

          return {
            success: true,
            assignmentId: assignment.id,
            assignedAt: assignment.assignedAt,
          };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      console.log("error assing prima", error)
      // Prisma P2034:
      // conflicto de escritura o fallo de serialización.
      //
      // La operación no se considera exitosa.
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
