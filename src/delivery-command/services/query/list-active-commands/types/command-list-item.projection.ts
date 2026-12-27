// projections/command-list-item.projection.ts
import { Prisma } from '@prisma/client';
import { DeliveryCommandListItem } from '../list-active-commands.result';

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
  orderId: true,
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

export type CommandListItemRecord = Prisma.DeliveryCommandV2GetPayload<{
  select: typeof COMMAND_LIST_ITEM_SELECT;
}>;

export function mapCommandToListItems(
  command: CommandListItemRecord,
): DeliveryCommandListItem[] {
  const baseItem = {
    commandId: command.id,
    source: command.source,
    orderId: command.orderId,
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