import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { CourierStatus, DeliveryStopStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const COURIER_SAFE_SELECT = {
  id: true,
  courierNumber: true,
  dni: true,
  deliveryCompanyId: true,
  mustChangePassword: true,
  fullName: true,
  phone: true,
  vehicleType: true,
  currentNodeId: true,
  status: true,
  isAvailable: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CourierSelect;

const AVAILABLE_STOP_SELECT = {
  id: true,
  commandId: true,
  destinationAddress: true,
  destinationLatitude: true,
  destinationLongitude: true,
  destinationStatus: true,
  distanceKm: true,
  quotedCost: true,
  status: true,
  paymentAmount: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  deliveryCompanyId: true,

  command: {
    select: {
      id: true,
      source: true,
      businessId: true,
      logisticsOriginId: true,
      orderId: true,
      logisticsNodeId: true,
      businessStatus: true,
      logisticsStatus: true,
      originName: true,
      originAddress: true,
      originLatitude: true,
      originLongitude: true,
      notes: true,
    },
  },
} satisfies Prisma.DeliveryStopSelect;

@Injectable()
export class CourierQueryService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      select: COURIER_SAFE_SELECT,
    });

    if (!courier) {
      throw new NotFoundException('Cadete no encontrado');
    }

    return courier;
  }

  async findAll() {
    return this.prisma.courier.findMany({
      select: COURIER_SAFE_SELECT,
      orderBy: [{ courierNumber: 'asc' }],
    });
  }

  async findWorkingCouriers() {
    return this.prisma.courier.findMany({
      where: {
        status: CourierStatus.ACTIVE,
        isAvailable: true,
      },
      select: COURIER_SAFE_SELECT,
      orderBy: { fullName: 'asc' },
    });
  }

  // ==================================================
  // COURIER APP
  // ==================================================

  async getAvailableStops(input: {
    courierId: string;
    companyId: string;
    nodeId: string;
  }) {
    const { courierId, companyId, nodeId } = input;
    const t0 = performance.now();

    const [courier, stops] = await Promise.all([
      this.prisma.courier.findFirst({
        where: {
          id: courierId,
          deliveryCompanyId: companyId,
          status: CourierStatus.ACTIVE,
          isAvailable: true,
        },
        select: { id: true },
      }),
      this.prisma.deliveryStop.findMany({
        where: {
          deliveryCompanyId: companyId,
          status: DeliveryStopStatus.PENDING,
          activeCourierId: null,
          command: {
            is: {
              logisticsNodeId: nodeId,
            },
          },
        },
        select: AVAILABLE_STOP_SELECT,
        orderBy: {
          createdAt: 'asc',
        },
      }),
    ]);

    const t1 = performance.now();

    if (!courier) {
      throw new ForbiddenException(
        'El cadete no está habilitado para operar en este nodo',
      );
    }

    console.log('[getAvailableStops timing]', {
      parallelQueriesMs: +(t1 - t0).toFixed(2),
      count: stops.length,
    });

    return stops;
  }

  async getStops(input: { courierId: string; companyId: string }) {
    const { courierId, companyId } = input;
    const stops = await this.prisma.deliveryStop.findMany({
      where: {
        deliveryCompanyId: companyId,
        status: {
          notIn: [DeliveryStopStatus.DELIVERED, DeliveryStopStatus.CANCELLED],
        },
        activeCourierId: courierId,
      },
      select: AVAILABLE_STOP_SELECT,
      orderBy: {
        createdAt: 'asc',
      },
    });

    return stops;
  }

  /**
   * Hidratación inicial de la flota de una empresa.
   * Devuelve todos los cadetes con su nodo actual y cantidad de paradas activas.
   * Los cambios posteriores se sincronizan por WebSocket.
   */
  async findByDeliveryCompany(deliveryCompanyId: string) {
    return this.prisma.courier.findMany({
      where: {
        deliveryCompanyId,
      },
      select: {
        id: true,
        courierNumber: true,
        currentNodeId: true,
        status: true,
        isAvailable: true,
        lastSeenAt: true,
      },
      orderBy: [{ isAvailable: 'desc' }, { lastSeenAt: 'desc' }],
    });
  }
}
