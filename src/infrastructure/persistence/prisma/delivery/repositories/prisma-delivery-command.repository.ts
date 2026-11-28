import { Injectable } from '@nestjs/common';
import {
  Prisma,
  CommandSource as PrismaCommandSource,
  BusinessCommandStatusV2 as PrismaBusinessStatus,
  LogisticsCommandStatusV2 as PrismaLogisticsStatus,
} from '@prisma/client';
import {
  BusinessCommandStatus,
  CommandSource,
  CommandStatuses,
  CreatedDeliveryCommand,
  CreateDeliveryCommandRecord,
  DeliveryCommandRepositoryPort,
  LogisticsCommandStatus,
} from 'src/cores/delivery-command-core/public';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PrismaDeliveryCommandRepository
  implements DeliveryCommandRepositoryPort
{
  private get db() {
    return this.tx ?? this.prisma;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly tx?: Prisma.TransactionClient,
  ) {}

  async existsActiveCompany(deliveryCompanyId: string): Promise<boolean> {
    const company = await this.db.deliveryCompany.findFirst({
      where: {
        id: deliveryCompanyId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    return company !== null;
  }

  async create(
    record: CreateDeliveryCommandRecord,
  ): Promise<CreatedDeliveryCommand> {
    const commandStart = performance.now();

    const command = await this.db.deliveryCommandV2.create({
      data: {
        source: record.source as PrismaCommandSource,
        deliveryCompanyId: record.deliveryCompanyId,
        businessId: record.businessId,
        logisticsOriginId: record.logisticsOriginId,
        orderId: record.orderId,

        businessStatus: record.businessStatus as PrismaBusinessStatus | null,

        logisticsStatus: record.logisticsStatus as PrismaLogisticsStatus,

        originName: record.originName,
        originAddress: record.originAddress,
        originLatitude: record.originLatitude,
        originLongitude: record.originLongitude,

        logisticsNodeId: record.nodeId,
        notes: record.notes,
        externalId: record.externalId,
      },
      select: {
        id: true,
        source: true,
        logisticsStatus: true,
        deliveryCompanyId: true,
      },
    });

    const commandEnd = performance.now();

    console.log("prisma, create command", {
      commandMs: commandEnd - commandStart,
    })

    return {
      commandId: command.id,
      source: command.source as CommandSource,
      deliveryCompanyId: command.deliveryCompanyId,
      logisticsStatus: command.logisticsStatus as LogisticsCommandStatus,
    };
  }

  async updateLogisticsStatusAccept(commandId: string): Promise<void> {
    await this.db.deliveryStop.updateMany({
      where: {
        commandId,
        status: 'PENDING',
      },
      data: {
        status: 'ACCEPTED',
      },
    });

    await this.db.deliveryCommandV2.update({
      where: {
        id: commandId,
        logisticsStatus: 'PENDING',
      },
      data: {
        logisticsStatus: 'ACCEPTED',
      },
    });
  }

  async findStatusesById(commandId: string): Promise<CommandStatuses | null> {
    const command = await this.db.deliveryCommandV2.findUnique({
      where: { id: commandId },
      select: {
        id: true,
        businessStatus: true,
        logisticsStatus: true,
      },
    });

    if (!command) return null;

    return {
      commandId: command.id,
      businessStatus: command.businessStatus as BusinessCommandStatus | null,
      logisticsStatus: command.logisticsStatus as LogisticsCommandStatus,
    };
  }

  async areAllDeliveryStopsFinished(commandId: string): Promise<boolean> {
    const deliveryStops = await this.db.deliveryStop.findMany({
      where: {
        commandId,
      },
      select: {
        status: true,
      },
    });

    return (
      deliveryStops.length > 0 &&
      deliveryStops.every(
        (stop) => stop.status === 'DELIVERED' || stop.status === 'CANCELLED',
      )
    );
  }

  async updateLogisticsStatus(
    commandId: string,
    expectedStatus: LogisticsCommandStatus,
    nextStatus: LogisticsCommandStatus,
    failureReason: string | null,
  ): Promise<boolean> {
    const result = await this.db.deliveryCommandV2.updateMany({
      where: {
        id: commandId,
        logisticsStatus: expectedStatus as PrismaLogisticsStatus,
      },
      data: {
        logisticsStatus: nextStatus as PrismaLogisticsStatus,
        failureReason,
      },
    });

    return result.count === 1;
  }

  async updateBusinessStatus(
    commandId: string,
    expectedStatus: BusinessCommandStatus | null,
    nextStatus: BusinessCommandStatus,
  ): Promise<boolean> {
    const result = await this.db.deliveryCommandV2.updateMany({
      where: {
        id: commandId,
        businessStatus: expectedStatus as PrismaBusinessStatus | null,
      },
      data: {
        businessStatus: nextStatus as PrismaBusinessStatus,
      },
    });

    return result.count === 1;
  }
}
