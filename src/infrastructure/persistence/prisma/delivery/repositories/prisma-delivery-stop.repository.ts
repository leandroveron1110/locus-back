import {
  Prisma,
  ActorType as PrismaActorType,
  DeliveryStopStatus as PrismaStopStatus,
  DestinationStatus as PrismaDestinationStatus,
  StopAssignmentStatus,
} from '@prisma/client';

import {
  ActorType,
  CreatedDeliveryStop,
  CreateDeliveryStopRecord,
  DeliveryStopDestinationRecord,
  DeliveryStopRepositoryPort,
  DeliveryStopStatus,
  DeliveryStopStatusRecord,
  DestinationStatus,
  UpdateDestinationRecord,
} from 'src/cores/delivery-stop-core/public';

import { PrismaService } from 'src/prisma/prisma.service';

export class PrismaDeliveryStopRepository
  implements DeliveryStopRepositoryPort
{
  private get db(): Prisma.TransactionClient | PrismaService {
    return this.tx ?? this.prisma;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly tx?: Prisma.TransactionClient,
  ) {}

  // --------------------------------------------------
  // CREATE
  // --------------------------------------------------

  async createMany(
    records: readonly CreateDeliveryStopRecord[],
  ): Promise<readonly CreatedDeliveryStop[]> {
    if (records.length === 0) {
      return [];
    }

    const created = await this.db.deliveryStop.createManyAndReturn({
      data: records.map((record) => ({
        commandId: record.commandId,
        deliveryCompanyId: record.deliveryCompanyId,

        destinationAddress: record.destinationAddress,
        destinationLatitude: record.destinationLatitude,
        destinationLongitude: record.destinationLongitude,

        destinationStatus: record.destinationStatus as PrismaDestinationStatus,

        distanceKm: record.distanceKm,
        quotedCost: record.quotedCost,
        paymentAmount: record.paymentAmount,

        status: record.status as PrismaStopStatus,

        notes: record.notes,
      })),
      select: {
        id: true,
      },
    });

    return created.map((stop) => ({
      stopId: stop.id,
    }));
  }

  // --------------------------------------------------
  // STATUS
  // --------------------------------------------------

  async findStatusById(
    stopId: string,
    deliveryCompanyId: string,
  ): Promise<DeliveryStopStatusRecord | null> {
    const stop = await this.db.deliveryStop.findFirst({
      where: {
        id: stopId,
        deliveryCompanyId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!stop) {
      return null;
    }

    return {
      stopId: stop.id,
      status: stop.status as DeliveryStopStatus,
    };
  }

  async accept(stopId: string, deliveryCompanyId: string): Promise<boolean> {
    const result = await this.db.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
        status: PrismaStopStatus.ASSIGNED,
      },
      data: {
        status: PrismaStopStatus.ACCEPTED,
      },
    });

    return result.count === 1;
  }

  async pickUp(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean> {
    const result = await this.db.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
        status: PrismaStopStatus.ACCEPTED,
      },
      data: {
        status: PrismaStopStatus.PICKED_UP,
        pickedUpAt: occurredAt,
      },
    });

    return result.count === 1;
  }

  async deliver(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean> {
    const result = await this.db.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
        status: PrismaStopStatus.PICKED_UP,
      },
      data: {
        status: PrismaStopStatus.DELIVERED,
        deliveredAt: occurredAt,
      },
    });

    if (result.count !== 1) return false;

    await this.db.stopAssignment.updateMany({
      where: {
        stopId,
      },
      data: {
        status: StopAssignmentStatus.COMPLETED,
      },
    });

    return true;
  }

  async fail(
    stopId: string,
    deliveryCompanyId: string,
    failureReason: string,
  ): Promise<boolean> {
    const result = await this.db.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
        status: {
          in: [
            PrismaStopStatus.PENDING,
            PrismaStopStatus.ASSIGNED,
            PrismaStopStatus.ACCEPTED,
            PrismaStopStatus.PICKED_UP,
          ],
        },
      },
      data: {
        status: PrismaStopStatus.FAILED,
        failureReason,
      },
    });

    return result.count === 1;
  }

  async cancel(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean> {
    const result = await this.db.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
        status: {
          in: [
            PrismaStopStatus.PENDING,
            PrismaStopStatus.ASSIGNED,
            PrismaStopStatus.ACCEPTED,
          ],
        },
      },
      data: {
        status: PrismaStopStatus.CANCELLED,
        cancelledAt: occurredAt,
      },
    });

    if (result.count !== 1) return false;

    await this.db.stopAssignment.updateMany({
      where: {
        stopId,
      },
      data: {
        status: StopAssignmentStatus.CANCELLED,
      },
    });

    return true;
  }

  async forceUpdateStatus(
    stopId: string,
    deliveryCompanyId: string,
    nextStatus: DeliveryStopStatus,
    occurredAt: Date,
  ): Promise<boolean> {
    const data: Prisma.DeliveryStopUpdateManyMutationInput = {
      status: nextStatus as PrismaStopStatus,
    };

    switch (nextStatus) {
      case DeliveryStopStatus.PICKED_UP:
        data.pickedUpAt = occurredAt;
        break;

      case DeliveryStopStatus.DELIVERED:
        data.deliveredAt = occurredAt;
        break;

      case DeliveryStopStatus.CANCELLED:
        data.cancelledAt = occurredAt;
        break;
    }

    const result = await this.db.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
      },
      data,
    });

    return result.count === 1;
  }

  // --------------------------------------------------
  // DESTINATION - READ
  // --------------------------------------------------

  async findDestinationById(
    stopId: string,
    deliveryCompanyId: string,
  ): Promise<DeliveryStopDestinationRecord | null> {
    const stop = await this.db.deliveryStop.findFirst({
      where: {
        id: stopId,
        deliveryCompanyId,
      },
      select: {
        id: true,
        destinationAddress: true,
        destinationLatitude: true,
        destinationLongitude: true,
        destinationStatus: true,
      },
    });

    if (!stop) {
      return null;
    }

    return {
      stopId: stop.id,
      address: stop.destinationAddress,
      latitude: stop.destinationLatitude,
      longitude: stop.destinationLongitude,
      destinationStatus: stop.destinationStatus as DestinationStatus,
    };
  }

  // --------------------------------------------------
  // DESTINATION - UPDATE + HISTORY
  // --------------------------------------------------

  async updateDestination(record: UpdateDestinationRecord): Promise<boolean> {
    const persist = async (tx: Prisma.TransactionClient): Promise<boolean> => {
      const updated = await tx.deliveryStop.updateMany({
        where: {
          id: record.stopId,
          deliveryCompanyId: record.deliveryCompanyId,

          // Control optimista de concurrencia:
          // el destino debe seguir siendo el que leímos.
          destinationAddress: record.previousAddress,
          destinationLatitude: record.previousLatitude,
          destinationLongitude: record.previousLongitude,

          destinationStatus:
            record.expectedDestinationStatus as PrismaDestinationStatus,
        },
        data: {
          destinationAddress: record.newAddress,
          destinationLatitude: record.newLatitude,
          destinationLongitude: record.newLongitude,

          // Un destino modificado requiere nueva confirmación.
          destinationStatus: PrismaDestinationStatus.PENDING,

          destinationConfirmedAt: null,
          destinationConfirmedByType: null,
          destinationConfirmedById: null,
        },
      });

      if (updated.count !== 1) {
        return false;
      }

      // await tx.deliveryStopDestinationHistory.create({
      //   data: {
      //     stopId: record.stopId,

      //     previousAddress: record.previousAddress,
      //     previousLatitude: record.previousLatitude,
      //     previousLongitude: record.previousLongitude,

      //     newAddress: record.newAddress,
      //     newLatitude: record.newLatitude,
      //     newLongitude: record.newLongitude,

      //     actorType: record.actorType as PrismaActorType,
      //     actorId: record.actorId,
      //     reason: record.reason,
      //   },
      // });

      return true;
    };

    if (this.tx) {
      return persist(this.tx);
    }

    return this.prisma.$transaction(persist);
  }

  // --------------------------------------------------
  // DESTINATION - CONFIRM
  // --------------------------------------------------

  async confirmDestination(
    stopId: string,
    deliveryCompanyId: string,
    actorType: ActorType,
    actorId: string | null,
    confirmedAt: Date,
  ): Promise<boolean> {
    const result = await this.db.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
        destinationStatus: PrismaDestinationStatus.PENDING,
        destinationAddress: {
          not: null,
        },
      },
      data: {
        destinationStatus: PrismaDestinationStatus.CONFIRMED,
        destinationConfirmedAt: confirmedAt,
        destinationConfirmedByType: actorType as PrismaActorType,
        destinationConfirmedById: actorId,
      },
    });

    return result.count === 1;
  }
}
