import { BadRequestException, Injectable } from '@nestjs/common';

import { LogisticsCommandStatusV2, Prisma } from '@prisma/client';

import { ListActiveCommandsDto } from './list-active-commands.dto';

import {
  DeliveryCommandListItem,
  ListActiveCommandsResult,
} from './list-active-commands.result';
import { PrismaService } from 'src/prisma/prisma.service';
import { DestinationStatus } from 'src/cores/delivery-stop-core/public';
import {
  COMMAND_LIST_ITEM_SELECT,
  mapCommandToListItems,
} from './types/command-list-item.projection';
import { DeliveryCommandListResult } from 'src/delivery-command/dtos/response/command-list.result';
import { mapCommandToListItemLogistics } from './types/command-list-item-logistics.projection';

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
      select: COMMAND_LIST_ITEM_SELECT,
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

  async getCommandListItemsById(input: {
    commandId: string;
    deliveryCompanyId: string;
  }): Promise<DeliveryCommandListItem[]> {
    const command = await this.prisma.deliveryCommandV2.findUnique({
      where: {
        id: input.commandId,
        deliveryCompanyId: input.deliveryCompanyId,
      },
      select: COMMAND_LIST_ITEM_SELECT,
    });

    if (!command) {
      return [];
    }

    return mapCommandToListItems(command);
  }

async getCommandListByBusinessId(
    logisticsOriginId: string,
  ): Promise<DeliveryCommandListResult[]> {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const commands = await this.prisma.deliveryCommandV2.findMany({
      where: {
        logisticsOriginId,
        OR: [
          // 1. Tiene al menos un stop activo (no entregado, no fallido, no cancelado)
          {
            stops: {
              some: {
                status: {
                  notIn: ['DELIVERED', 'FAILED', 'CANCELLED'],
                },
              },
            },
          },
          // 2. Todos sus stops están cerrados, pero se actualizó en las últimas 2 horas
          {
            stops: {
              none: {
                status: {
                  notIn: ['DELIVERED', 'FAILED', 'CANCELLED'],
                },
              },
            },
            updatedAt: {
              gte: twoHoursAgo,
            },
          },
        ],
      },
      select: COMMAND_LIST_ITEM_SELECT,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return commands.map(mapCommandToListItemLogistics);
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
