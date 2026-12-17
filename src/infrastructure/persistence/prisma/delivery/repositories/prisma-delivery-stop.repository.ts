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
  ): Promise<CreatedDeliveryStop[]> {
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
        commandId: true,
        deliveryCompanyId: true,

        destinationAddress: true,
        destinationLatitude: true,
        destinationLongitude: true,

        destinationStatus: true,

        distanceKm: true,
        quotedCost: true,
        paymentAmount: true,

        status: true,

        notes: true,
      },
    });

    return created.map((d) => {
      return {
        commandId: d.commandId,
        deliveryCompanyId: d.deliveryCompanyId,
        destinationStatus: d.destinationStatus as DestinationStatus,
        id: d.id,
        notes: d.notes || undefined,
        status: d.status as DeliveryStopStatus,
        destinationAddress: d.destinationAddress || undefined,
        destinationLatitude: d.destinationLatitude || undefined,
        destinationLongitude: d.destinationLongitude || undefined,
        distanceKm: d.distanceKm || undefined,
        paymentAmount: d.paymentAmount || undefined,
        quotedCost: d.quotedCost || undefined,
      };
    });
  }

  // --------------------------------------------------
  // STATUS
  // --------------------------------------------------

  async findStatusById(
    stopId: string,
    deliveryCompanyId: string,
  ): Promise<DeliveryStopStatusRecord | null> {
    const stop = await this.prisma.deliveryStop.findUnique({
      where: {
        id: stopId,
      },
      select: {
        id: true,
        status: true,
        command: {
          select: {
            logisticsOriginId: true,
            id: true,
          },
        },
      },
    });

    if (!stop) {
      return null;
    }

    return {
      stopId: stop.id,
      status: stop.status as DeliveryStopStatus,
      logisticsOriginId: stop.command.logisticsOriginId,
      commandId: stop.command.id,
    };
  }

  async pickUp(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean> {
    const result = await this.prisma.deliveryStop.updateMany({
      where: {
        id: stopId,
        deliveryCompanyId,
        status: PrismaStopStatus.ASSIGNED,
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
    try {
      const result = await this.prisma.deliveryStop.update({
        where: {
          id: stopId,
          status: PrismaStopStatus.PICKED_UP,
        },
        data: {
          status: PrismaStopStatus.DELIVERED,
          deliveredAt: occurredAt,
        },
      });
      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return false;
      }

      throw error;
    }
  }

  async fail(
    stopId: string,
    deliveryCompanyId: string,
    failureReason: string,
  ): Promise<boolean> {
    try {
      await this.prisma.deliveryStop.update({
        where: {
          id: stopId,
          deliveryCompanyId,
          status: {
            in: [
              PrismaStopStatus.PENDING,
              PrismaStopStatus.ASSIGNED,
              PrismaStopStatus.PICKED_UP,
            ],
          },
        },
        data: {
          status: PrismaStopStatus.FAILED,
          failureReason,
        },
      });
      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return false;
      }

      throw error;
    }
  }

  async cancel(
    stopId: string,
    deliveryCompanyId: string,
    occurredAt: Date,
  ): Promise<boolean> {
    try {
      await this.db.deliveryStop.update({
        where: {
          id: stopId,
          status: {
            in: [PrismaStopStatus.PENDING, PrismaStopStatus.ASSIGNED],
          },
        },
        data: {
          status: PrismaStopStatus.CANCELLED,
          cancelledAt: occurredAt,
        },
      });

      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return false;
      }

      throw error;
    }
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
    const stop = await this.prisma.deliveryStop.findUnique({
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
    try {
      await this.prisma.deliveryStop.update({
        where: {
          id: record.stopId,
        },
        data: {
          destinationAddress: record.newAddress,
          destinationLatitude: record.newLatitude,
          destinationLongitude: record.newLongitude,
          distanceKm: record.distanceKm ?? undefined,
          quotedCost: record.quotedCost ?? undefined,
          paymentAmount: record.paymentAmount ?? undefined,
          notes: record.notes ?? undefined,
        },
      });

      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return false;
      }

      throw error;
    }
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
    try {
      await this.prisma.deliveryStop.update({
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

      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return false;
      }

      throw error;
    }
  }
}
