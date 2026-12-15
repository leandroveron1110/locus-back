
import { Prisma } from '@prisma/client';
import { DeliveryCommandListResult } from 'src/delivery-command/dtos/response/command-list.result';

export const COMMAND_LIST_ITEM_SELECT = {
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
    orderBy: {
      createdAt: 'asc',
    },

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

export type CommandListItemRecord =
  Prisma.DeliveryCommandV2GetPayload<{
    select: typeof COMMAND_LIST_ITEM_SELECT;
  }>;

export function mapCommandToListItemLogistics(
  command: CommandListItemRecord,
): DeliveryCommandListResult {
  return {
    id: command.id,
    source: command.source,

    logisticsOriginId: command.logisticsOriginId,
    businessId: command.businessId,

    logisticsStatus: command.logisticsStatus,
    businessStatus: command.businessStatus,

    createdAt: command.createdAt,
    updatedAt: command.updatedAt,

    notes: command.notes,
    failureReason: command.failureReason,

    origin: {
      name: command.originName,
      address: command.originAddress,
      latitude: command.originLatitude,
      longitude: command.originLongitude,

      nodeId: command.logisticsNodeId,
      nodeName: command.logisticsNode?.name ?? null,
      nodeCode: command.logisticsNode?.code ?? null,
    },

    stops: command.stops.map((stop) => ({
      id: stop.id,

      destination: {
        address: stop.destinationAddress,
        latitude: stop.destinationLatitude,
        longitude: stop.destinationLongitude,
        status: stop.destinationStatus,
      },

      status: stop.status,

      courier: stop.activeCourier
        ? {
            id: stop.activeCourier.id,
            fullName: stop.activeCourier.fullName,
            phone: stop.activeCourier.phone,
            courierNumber: stop.activeCourier.courierNumber,
          }
        : null,

      distanceKm: stop.distanceKm,
      quotedCost: stop.quotedCost,
      paymentAmount: stop.paymentAmount,

      notes: stop.notes,
      failureReason: stop.failureReason,
    })),
  };
}
