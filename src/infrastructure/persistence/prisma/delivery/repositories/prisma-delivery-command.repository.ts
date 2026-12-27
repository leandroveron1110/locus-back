import { Injectable } from '@nestjs/common';
import {
  Prisma,
  CommandSource as PrismaCommandSource,
  BusinessCommandStatusV2 as PrismaBusinessStatus,
  LogisticsCommandStatusV2 as PrismaLogisticsStatus,
} from '@prisma/client';
import {
  BusinessCommandStatus,
  CommandByOrderId,
  CommandSource,
  CommandStatuses,
  CreatedDeliveryCommand,
  CreateDeliveryCommandRecord,
  DeliveryCommandRepositoryPort,
  LogisticsCommandStatus,
} from 'src/cores/delivery-command-core/public';
import { PrismaService } from 'src/prisma/prisma.service';

type GeoPosition = [number, number]; // [lng, lat]
type GeoRing = GeoPosition[];

type GeoJsonPolygonLike = {
  type: 'Polygon';
  coordinates: GeoRing[];
};

type LogisticsNodeWithPolygon = {
  id: string;
  polygon: unknown;
};

const BORDER_EPS_DEG = 1e-9;

@Injectable()
export class PrismaDeliveryCommandRepository
  implements DeliveryCommandRepositoryPort
{
  private get db(): Prisma.TransactionClient | PrismaService {
    return this.tx ?? this.prisma;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly tx?: Prisma.TransactionClient,
  ) {}

  async findByOrderID(orderId: string): Promise<CommandByOrderId[]> {
    try {
      const resultCommand = await this.prisma.deliveryCommandV2.findMany({
        where: {
          orderId: orderId,
        },
        select: {
          id: true,
          orderId: true,
          stops: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      });

      return resultCommand;
    } catch (error) {
      throw error;
    }
  }

  async cancelForBusiness(
    commandIds: string[],
    stopIds: string[],
  ): Promise<boolean> {
    const hasCommands = commandIds.length > 0;
    const hasStops = stopIds.length > 0;
    if (!hasCommands && !hasStops) return false;

    const now = new Date();

    if (hasCommands && hasStops) {
      const commands = await this.db.deliveryCommandV2.updateMany({
        where: { id: { in: commandIds } },
        data: {
          businessStatus: 'CANCELLED',
        },
      });
      const stops = await this.db.deliveryStop.updateMany({
        where: {
          id: { in: stopIds },
        },
        data: {
          status: 'CANCELLED',
          cancelledAt: now,
        },
      });

      return commands.count > 0 || stops.count > 0;
    }

    if (hasCommands) {
      const res = await this.db.deliveryCommandV2.updateMany({
        where: { id: { in: commandIds } },
        data: {
          businessStatus: 'CANCELLED',
          logisticsStatus: 'CANCELLED',
        },
      });
      return res.count > 0;
    }

    const res = await this.db.deliveryStop.updateMany({
      where: { id: { in: stopIds } },
      data: {
        status: 'CANCELLED',
        cancelledAt: now,
      },
    });
    return res.count > 0;
  }

  parseGeoJsonPolygon(raw: unknown): GeoJsonPolygonLike | null {
    if (!raw) return null;

    let parsed: unknown = raw;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch {
        return null;
      }
    }

    if (typeof parsed !== 'object' || parsed === null) return null;

    const candidate = parsed as { type?: unknown; coordinates?: unknown };
    if (candidate.type !== 'Polygon' || !Array.isArray(candidate.coordinates)) {
      return null;
    }

    return {
      type: 'Polygon',
      coordinates: candidate.coordinates as GeoRing[],
    };
  }

  isPointOnSegment(
    x: number,
    y: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    eps = BORDER_EPS_DEG,
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const px = x - x1;
    const py = y - y1;

    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
      return px * px + py * py <= eps * eps;
    }

    const cross = px * dy - py * dx;
    const len = Math.sqrt(lenSq);
    if (Math.abs(cross) > eps * len) {
      return false;
    }

    const dot = px * dx + py * dy;
    return dot >= -eps * len && dot <= lenSq + eps * len;
  }

  isPointInRing(latitude: number, longitude: number, ring: GeoRing): boolean {
    if (!Array.isArray(ring) || ring.length < 3) {
      return false;
    }

    let inside = false;

    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const p1 = ring[j];
      const p2 = ring[i];
      if (!p1 || !p2) continue;

      const [x1, y1] = p1;
      const [x2, y2] = p2;

      if (this.isPointOnSegment(longitude, latitude, x1, y1, x2, y2)) {
        return true;
      }

      const intersects =
        y1 > latitude !== y2 > latitude &&
        longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1;

      if (intersects) {
        inside = !inside;
      }
    }

    return inside;
  }

  isPointInPolygon(
    latitude: number,
    longitude: number,
    polygon: GeoJsonPolygonLike | null,
  ): boolean {
    const rings = polygon?.coordinates;
    if (!Array.isArray(rings) || rings.length === 0 || !rings[0]?.length) {
      return false;
    }

    if (!this.isPointInRing(latitude, longitude, rings[0])) {
      return false;
    }

    for (let i = 1; i < rings.length; i++) {
      const hole = rings[i];
      if (
        Array.isArray(hole) &&
        this.isPointInRing(latitude, longitude, hole)
      ) {
        return false;
      }
    }

    return true;
  }

  private async resolveLogisticsNodeId(
    latitude: number | null | undefined,
    longitude: number | null | undefined,
  ): Promise<string | null> {
    if (latitude == null || longitude == null) {
      return null;
    }

    const nodes: LogisticsNodeWithPolygon[] =
      await this.db.logisticsNode.findMany({
        where: {
          isActive: true,
        },
        select: {
          id: true,
          polygon: true,
        },
      });

    for (const node of nodes) {
      const polygon = this.parseGeoJsonPolygon(node.polygon);
      if (this.isPointInPolygon(latitude, longitude, polygon)) {
        return node.id;
      }
    }

    return null;
  }

  async existsActiveCompany(deliveryCompanyId: string): Promise<boolean> {
    const company = await this.db.deliveryCompany.findUnique({
      where: {
        id: deliveryCompanyId,
      },
      select: {
        isActive: true,
      },
    });

    return company?.isActive === true;
  }

  async create(
    record: CreateDeliveryCommandRecord,
  ): Promise<CreatedDeliveryCommand> {
    let logisticsOriginId = record.logisticsOriginId;
    let nodeId = record.nodeId;

    if (record.businessId) {
      const logistics = await this.db.logisticsOrigin.findUnique({
        where: {
          businessId_deliveryCompanyId: {
            businessId: record.businessId,
            deliveryCompanyId: record.deliveryCompanyId,
          },
        },
        select: {
          id: true,
          logisticsNodeId: true,
        },
      });

      if (logistics) {
        logisticsOriginId = logistics.id;

        if (logistics.logisticsNodeId) {
          nodeId = logistics.logisticsNodeId;
        } else {
          const resolvedNodeId = await this.resolveLogisticsNodeId(
            record.originLatitude,
            record.originLongitude,
          );

          await this.db.logisticsOrigin.update({
            where: { id: logistics.id },
            data: {
              address: record.originAddress,
              latitude: record.originLatitude,
              longitude: record.originLongitude,
              logisticsNodeId: resolvedNodeId,
            },
          });

          nodeId = resolvedNodeId;
        }
      } else {
        const resolvedNodeId = await this.resolveLogisticsNodeId(
          record.originLatitude,
          record.originLongitude,
        );

        const createdOrigin = await this.db.logisticsOrigin.create({
          data: {
            address: record.originAddress,
            latitude: record.originLatitude,
            longitude: record.originLongitude,
            name: record.originName || 'sin nombre',
            businessId: record.businessId,
            deliveryCompanyId: record.deliveryCompanyId,
            isActive: true,
            logisticsNodeId: resolvedNodeId,
          },
          select: {
            id: true,
            logisticsNodeId: true,
          },
        });

        logisticsOriginId = createdOrigin.id;
        nodeId = createdOrigin.logisticsNodeId;
      }
    } else if (!nodeId) {
      nodeId = await this.resolveLogisticsNodeId(
        record.originLatitude,
        record.originLongitude,
      );
    }

    const command = await this.db.deliveryCommandV2.create({
      data: {
        source: record.source as PrismaCommandSource,
        deliveryCompanyId: record.deliveryCompanyId,
        businessId: record.businessId,
        logisticsOriginId,
        orderId: record.orderId,
        businessStatus: record.businessStatus as PrismaBusinessStatus | null,
        logisticsStatus: record.logisticsStatus as PrismaLogisticsStatus,
        originName: record.originName,
        originAddress: record.originAddress,
        originLatitude: record.originLatitude,
        originLongitude: record.originLongitude,
        logisticsNodeId: nodeId,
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

    return {
      commandId: command.id,
      logisticsOriginId,
      source: command.source as CommandSource,
      deliveryCompanyId: command.deliveryCompanyId,
      logisticsStatus: command.logisticsStatus as LogisticsCommandStatus,
    };
  }

  async updateLogisticsStatusAccept(commandId: string): Promise<void> {
    const result = await this.db.deliveryCommandV2.updateMany({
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
        logisticsOriginId: true,
      },
    });

    if (!command) return null;

    return {
      commandId: command.id,
      businessStatus: command.businessStatus as BusinessCommandStatus | null,
      logisticsStatus: command.logisticsStatus as LogisticsCommandStatus,
      logisticsOriginId: command.logisticsOriginId,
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
        (stop) =>
          stop.status === 'DELIVERED' ||
          stop.status === 'CANCELLED' ||
          stop.status === 'FAILED',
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
