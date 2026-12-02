import { BadRequestException, Injectable } from '@nestjs/common';

import { LogisticsCommandStatusV2, Prisma } from '@prisma/client';

import { ListActiveCommandsDto } from './list-active-commands.dto';

import {
  DeliveryCommandListItem,
  ListActiveCommandsResult,
} from './list-active-commands.result';
import { PrismaService } from 'src/prisma/prisma.service';
import { DestinationStatus } from 'src/cores/delivery-stop-core/public';

interface CommandCursor {
  id: string;
  createdAt: Date;
}

@Injectable()
export class ListActiveCommandsQuery {
  private readonly PAGE_SIZE = 50;

  private readonly ACTIVE_STATUSES = [
    LogisticsCommandStatusV2.PENDING,
    LogisticsCommandStatusV2.QUOTED,
    LogisticsCommandStatusV2.ACCEPTED,
    LogisticsCommandStatusV2.ASSIGNED,
    LogisticsCommandStatusV2.IN_TRANSIT,
  ];

  constructor(private readonly prisma: PrismaService) {}

  async execute(
    input: ListActiveCommandsDto,
  ): Promise<ListActiveCommandsResult> {
    const cursor = input.cursor ? this.decodeCursor(input.cursor) : null;

    const ACTIVE_COMMAND_SELECT = {
      id: true,
      source: true,
      logisticsOriginId: true,
      businessId: true,
      logisticsStatus: true,
      businessStatus: true,
      createdAt: true,
      updatedAt: true,
      notes: true,
      failureReason: true,
      originName: true,
      originAddress: true,
      originLatitude: true,
      originLongitude: true,
      logisticsNodeId: true,
      logisticsNode: {
        select: {
          id: true,
          name: true,
          code: true,
        },
      },
      stops: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          destinationAddress: true,
          destinationLatitude: true,
          destinationLongitude: true,
          destinationStatus: true,
          status: true,
          distanceKm: true,
          quotedCost: true,
          paymentAmount: true,
          notes: true,
          failureReason: true,
          activeCourier: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              courierNumber: true,
            },
          },
        },
      },
    } satisfies Prisma.DeliveryCommandV2Select;

    type ActiveCommandRecord = Prisma.DeliveryCommandV2GetPayload<{
      select: typeof ACTIVE_COMMAND_SELECT;
    }>;

    function mapCommandToListItems(
      command: ActiveCommandRecord,
    ): DeliveryCommandListItem[] {
      const baseItem = {
        commandId: command.id,
        source: command.source,
        logisticsStatus: command.logisticsStatus,
        businessStatus: command.businessStatus,
        createdAt: command.createdAt,
        updatedAt: command.updatedAt,
        commandNotes: command.notes,
        commandFailureReason: command.failureReason,
        origin: {
          name: command.originName,
          address: command.originAddress,
          latitude: command.originLatitude,
          longitude: command.originLongitude,
          nodeId: command.logisticsNodeId,
          nodeName: command.logisticsNode?.name ?? null,
          nodeCode: command.logisticsNode?.code ?? null,
        },
      };

      if (command.stops.length === 0) {
        return [
          {
            ...baseItem,
            stopId: null,
            destination: null,
            delivery: null,
            distanceKm: null,
            quotedCost: null,
            paymentAmount: null,
            stopNotes: null,
            stopFailureReason: null,
          },
        ];
      }

      return command.stops.map((stop) => ({
        ...baseItem,
        stopId: stop.id,
        destination: {
          address: stop.destinationAddress ?? null,
          latitude: stop.destinationLatitude ?? null,
          longitude: stop.destinationLongitude ?? null,
          status: stop.destinationStatus,
        },
        delivery: {
          status: stop.status,
          courierId: stop.activeCourier?.id ?? null,
          courierName: stop.activeCourier?.fullName ?? null,
          courierPhone: stop.activeCourier?.phone ?? null,
          courierNumber: stop.activeCourier?.courierNumber ?? null,
        },
        distanceKm: stop.distanceKm,
        quotedCost: stop.quotedCost,
        paymentAmount: stop.paymentAmount,
        stopNotes: stop.notes,
        stopFailureReason: stop.failureReason,
      }));
    }

    // En tu método del servicio/repositorio:
    const commands = await this.prisma.deliveryCommandV2.findMany({
      where: {
        deliveryCompanyId: input.deliveryCompanyId,
        logisticsStatus: { in: this.ACTIVE_STATUSES },
        ...(cursor && {
          OR: [
            { createdAt: { lt: cursor.createdAt } },
            { createdAt: cursor.createdAt, id: { lt: cursor.id } },
          ],
        }),
      },
      select: ACTIVE_COMMAND_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: this.PAGE_SIZE + 1,
    });

    const hasMore = commands.length > this.PAGE_SIZE;
    const pageCommands = hasMore ? commands.slice(0, this.PAGE_SIZE) : commands;
    const items = pageCommands.flatMap(mapCommandToListItems);

    const lastCommand = pageCommands.at(-1);

    const nextCursor =
      hasMore && lastCommand
        ? this.encodeCursor({
            id: lastCommand.id,
            createdAt: lastCommand.createdAt,
          })
        : null;

    // --------------------------------------------------
    // Resultado
    // --------------------------------------------------

    const stopCount = pageCommands.reduce(
      (total, command) => total + command.stops.length,
      0,
    );

    return {
      items,

      pagination: {
        hasMore,
        nextCursor,
      },

      meta: {
        commandCount: pageCommands.length,
        stopCount,
      },
    };
  }

  // ==================================================
  // Cursor
  // ==================================================

  private encodeCursor(cursor: CommandCursor): string {
    const payload = {
      id: cursor.id,
      createdAt: cursor.createdAt.toISOString(),
    };

    return Buffer.from(JSON.stringify(payload)).toString('base64url');
  }

  private decodeCursor(value: string): CommandCursor {
    try {
      const decoded = Buffer.from(value, 'base64url').toString('utf8');

      const parsed = JSON.parse(decoded);

      if (
        typeof parsed.id !== 'string' ||
        typeof parsed.createdAt !== 'string'
      ) {
        throw new Error('Invalid cursor structure');
      }

      const createdAt = new Date(parsed.createdAt);

      if (Number.isNaN(createdAt.getTime())) {
        throw new Error('Invalid cursor date');
      }

      return {
        id: parsed.id,
        createdAt,
      };
    } catch {
      throw new BadRequestException('El cursor de paginación no es válido.');
    }
  }
}
