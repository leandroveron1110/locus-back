
import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

const COURIER_ONLINE_WINDOW_MS = 2 * 60 * 1000;

type StopMetrics = {
  totalStopsCount: number;
  pendingStopsCount: number;
  assignedStopsCount: number;
  acceptedStopsCount: number;
  pickedUpStopsCount: number;
};

type CourierMetrics = {
  activeCouriersCount: number;
  availableCouriersCount: number;
  busyCouriersCount: number;
  transitCouriersCount: number;
};

type NodeMetrics = StopMetrics &
  CourierMetrics & {
    commandsCount: number;
  };

@Injectable()
export class ControlNodesService {
  constructor(private readonly prisma: PrismaService) {}

  async getControlNodes(deliveryCompanyId: string) {
    const generatedAt = new Date();

    const onlineSince = new Date(
      generatedAt.getTime() - COURIER_ONLINE_WINDOW_MS,
    );

    const [commands, stopsByCommand, couriers] = await Promise.all([
      this.prisma.deliveryCommandV2.findMany({
        where: {
      deliveryCompanyId,
      logisticsStatus: {
        notIn: ['COMPLETED', 'CANCELLED', 'REJECTED'],
      },
    },
        select: {
          id: true,
          logisticsNodeId: true,
          source: true,
          logisticsStatus: true,
          originName: true,
          originAddress: true,
          originLatitude: true,
          originLongitude: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'asc',
        },
      }),

      this.prisma.deliveryStop.groupBy({
        by: ['commandId', 'status'],
        where: {
          deliveryCompanyId,
          command: {
            is: {
      deliveryCompanyId,
      logisticsStatus: {
        notIn: ['COMPLETED', 'CANCELLED', 'REJECTED'],
      },
    },
          },
        },
        _count: {
          _all: true,
        },
      }),

      this.prisma.courier.findMany({
        where: {
          deliveryCompanyId,
          status: 'ACTIVE',
          lastSeenAt: {
            gte: onlineSince,
          },
        },
        select: {
          id: true,
          currentNodeId: true,
          targetNodeId: true,
          isAvailable: true,
        },
      }),
    ]);

    const emptyStopMetrics = (): StopMetrics => ({
      totalStopsCount: 0,
      pendingStopsCount: 0,
      assignedStopsCount: 0,
      acceptedStopsCount: 0,
      pickedUpStopsCount: 0,
    });

    const emptyCourierMetrics = (): CourierMetrics => ({
      activeCouriersCount: 0,
      availableCouriersCount: 0,
      busyCouriersCount: 0,
      transitCouriersCount: 0,
    });

    const emptyNodeMetrics = (): NodeMetrics => ({
      commandsCount: 0,
      ...emptyStopMetrics(),
      ...emptyCourierMetrics(),
    });

    // ---------------------------------------------------------
    // MÉTRICAS DE STOPS POR COMMAND
    // ---------------------------------------------------------

    const commandMetrics = new Map<string, StopMetrics>();

    for (const group of stopsByCommand) {
      let metrics = commandMetrics.get(group.commandId);

      if (!metrics) {
        metrics = emptyStopMetrics();
        commandMetrics.set(group.commandId, metrics);
      }

      const count = group._count._all;

      metrics.totalStopsCount += count;

      switch (group.status) {
        case 'PENDING':
          metrics.pendingStopsCount += count;
          break;

        case 'ASSIGNED':
          metrics.assignedStopsCount += count;
          break;

        case 'ACCEPTED':
          metrics.acceptedStopsCount += count;
          break;

        case 'PICKED_UP':
          metrics.pickedUpStopsCount += count;
          break;
      }
    }

    // ---------------------------------------------------------
    // MÉTRICAS DE CADETES POR NODO
    // ---------------------------------------------------------

    const courierMetricsByNode = new Map<string, CourierMetrics>();

    const transitCouriersCount = couriers.filter(
      (courier) =>
        courier.currentNodeId === null &&
        courier.targetNodeId !== null,
    ).length;

    for (const courier of couriers) {
      // Los cadetes en tránsito no pertenecen a un nodo actual.
      if (!courier.currentNodeId) {
        continue;
      }

      let metrics = courierMetricsByNode.get(courier.currentNodeId);

      if (!metrics) {
        metrics = emptyCourierMetrics();
        courierMetricsByNode.set(courier.currentNodeId, metrics);
      }

      metrics.activeCouriersCount++;

      if (courier.isAvailable) {
        metrics.availableCouriersCount++;
      } else {
        metrics.busyCouriersCount++;
      }
    }

    // ---------------------------------------------------------
    // CONSTRUIR NODOS Y COMMANDS
    // ---------------------------------------------------------

    const nodesMap = new Map<string, NodeMetrics>();
    const formattedCommands = [];
    const unassignedCommands = [];

    for (const command of commands) {
      const metrics =
        commandMetrics.get(command.id) ?? emptyStopMetrics();

      const formattedCommand = {
        id: command.id,
        nodeId: command.logisticsNodeId,
        source: command.source,
        logisticsStatus: command.logisticsStatus,

        origin: {
          name: command.originName,
          address: command.originAddress,
          latitude: command.originLatitude,
          longitude: command.originLongitude,
        },

        metrics,
        createdAt: command.createdAt,
      };

      if (!command.logisticsNodeId) {
        unassignedCommands.push(formattedCommand as never);
        continue;
      }

      let node = nodesMap.get(command.logisticsNodeId);

      if (!node) {
        node = emptyNodeMetrics();
        nodesMap.set(command.logisticsNodeId, node);
      }

      node.commandsCount++;
      node.totalStopsCount += metrics.totalStopsCount;
      node.pendingStopsCount += metrics.pendingStopsCount;
      node.assignedStopsCount += metrics.assignedStopsCount;
      node.acceptedStopsCount += metrics.acceptedStopsCount;
      node.pickedUpStopsCount += metrics.pickedUpStopsCount;

      formattedCommands.push(formattedCommand as never);
    }

    // Incorporar nodos que tienen cadetes pero ningún Command.
    for (const [nodeId, courierMetrics] of courierMetricsByNode) {
      let node = nodesMap.get(nodeId);

      if (!node) {
        node = emptyNodeMetrics();
        nodesMap.set(nodeId, node);
      }

      Object.assign(node, courierMetrics);
    }

    // Los cadetes en tránsito no se asignan artificialmente
    // a un nodo. Se informan en el resumen general.
    return {
      generatedAt: generatedAt.toISOString(),

      nodes: Array.from(nodesMap.entries()).map(([id, metrics]) => ({
        id,
        metrics,
      })),

      commands: formattedCommands,

      unassignedCommands,

      courierSummary: {
        onlineCouriersCount: couriers.length,
        transitCouriersCount,
      },
    };
  }
}
