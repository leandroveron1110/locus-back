// // delivery-queries-v2.service.ts
// import { Injectable } from '@nestjs/common';
// import { PrismaService } from 'src/prisma/prisma.service';
// import {
//   BusinessCommandStatusV2,
//   CommandSource,
//   DeliveryStopStatus,
//   LogisticsCommandStatusV2,
//   Prisma,
// } from '@prisma/client';

// const STOP_SUMMARY_SELECT = {
//   id: true,
//   commandId: true,
//   routeId: true,
//   activeCourierId: true,
//   sequence: true,
//   destinationAddress: true,
//   destinationLatitude: true,
//   destinationLongitude: true,
//   distanceKm: true,
//   quotedCost: true,
//   paymentAmount: true,
//   notes: true,
//   failureReason: true,
//   status: true,
//   pickedUpAt: true,
//   deliveredAt: true,
//   cancelledAt: true,
//   createdAt: true,
//   updatedAt: true,
//   activeCourier: {
//     select: {
//       id: true,
//       fullName: true,
//       phone: true,
//       vehicleType: true,
//     },
//   },
// } satisfies Prisma.DeliveryStopSelect;

// @Injectable()
// export class DeliveryQueriesV2Service {
//   constructor(private readonly prisma: PrismaService) {}

//   private getStartOfToday(): Date {
//     const today = new Date();
//     today.setHours(0, 0, 0, 0);
//     return today;
//   }

//   // ==========================================================================
//   // QUERIES DE NEGOCIO (Solo del día actual)
//   // ==========================================================================

//   /**
//    * 1. Cotizaciones o precios actualizados visibles para la caja del negocio.
//    * Trae los comandos activos del día con sus paradas para evaluar costos y estados.
//    */
//   async getBusinessQuotesResolved(businessId: string) {
//     const today = this.getStartOfToday();

//     return this.prisma.deliveryCommandV2.findMany({
//       where: {
//         businessId,
//         businessStatus: {
//           notIn: [
//             BusinessCommandStatusV2.COMPLETED,
//             BusinessCommandStatusV2.CANCELLED,
//           ],
//         },
//         createdAt: { gte: today },
//       },
//       select: {
//         id: true,
//         source: true,
//         orderId: true,
//         requiredCouriers: true,
//         assignedCouriers: true,
//         businessStatus: true,
//         logisticsStatus: true,
//         updatedAt: true,
//         stops: {
//           orderBy: { sequence: 'asc' },
//           select: STOP_SUMMARY_SELECT,
//         },
//       },
//       orderBy: { updatedAt: 'desc' },
//       take: 50,
//     });
//   }

//   /**
//    * 2. Despachos y entregas completadas del día para el negocio.
//    */
//   async getBusinessDispatchesAccepted(businessId: string) {
//     const today = this.getStartOfToday();

//     return this.prisma.deliveryCommandV2.findMany({
//       where: {
//         businessId,
//         businessStatus: BusinessCommandStatusV2.COMPLETED,
//         createdAt: { gte: today },
//       },
//       select: {
//         id: true,
//         source: true,
//         orderId: true,
//         requiredCouriers: true,
//         assignedCouriers: true,
//         notes: true,
//         updatedAt: true,
//         stops: {
//           orderBy: { sequence: 'asc' },
//           select: STOP_SUMMARY_SELECT,
//         },
//       },
//       orderBy: { updatedAt: 'desc' },
//       take: 50,
//     });
//   }

//   // ==========================================================================
//   // QUERIES DE LOGÍSTICA / BASE (Separadas por flujo operativo)
//   // ==========================================================================

//   /**
//    * 1. Cola de Cotizaciones Pendientes para Base
//    * Pedidos donde el negocio pidió cotizar y logística todavía no cerró precio.
//    */
//   async getBaseUrgentQuotes(filters: {
//     zoneId?: string;
//     limit?: number;
//     page?: number;
//   }) {
//     const limit = filters.limit || 50;
//     const page = filters.page || 1;
//     const skip = (page - 1) * limit;
//     const todayStart = this.getStartOfToday();

//     return this.prisma.deliveryCommandV2.findMany({
//       where: {
//         businessStatus: BusinessCommandStatusV2.QUOTE_REQUESTED,
//         logisticsStatus: {
//           in: [LogisticsCommandStatusV2.PENDING],
//         },
//         createdAt: { gte: todayStart },
//         ...(filters.zoneId ? { zoneId: filters.zoneId } : {}),
//       },
//       select: {
//         id: true,
//         source: true,
//         businessId: true,
//         logisticsOriginId: true,
//         originName: true,
//         originAddress: true,
//         originLatitude: true,
//         originLongitude: true,
//         zoneId: true,
//         businessStatus: true,
//         assignedCouriers: true,
//         logisticsStatus: true,
//         notes: true,
//         createdAt: true,
//         stops: {
//           orderBy: { sequence: 'asc' },
//           select: STOP_SUMMARY_SELECT,
//         },
//       },
//       orderBy: { createdAt: 'asc' },
//       skip,
//       take: limit,
//     });
//   }

//   /**
//    * 2. Despachos pendientes de gestión/asignación en Base
//    */
//   async getBasePendingDispatches(filters: {
//     zoneId?: string;
//     limit?: number;
//     page?: number;
//   }) {
//     const limit = filters.limit || 50;
//     const page = filters.page || 1;
//     const skip = (page - 1) * limit;
//     const todayStart = this.getStartOfToday();

//     return this.prisma.deliveryCommandV2.findMany({
//       where: {
//         businessStatus: BusinessCommandStatusV2.DISPATCH_REQUESTED,
//         logisticsStatus: {
//           notIn: [
//             LogisticsCommandStatusV2.COMPLETED,
//             LogisticsCommandStatusV2.REJECTED,
//           ],
//         },
//         createdAt: { gte: todayStart },
//         ...(filters.zoneId ? { zoneId: filters.zoneId } : {}),
//       },
//       select: {
//         id: true,
//         source: true,
//         businessId: true,
//         logisticsOriginId: true,
//         orderId: true,
//         originName: true,
//         originAddress: true,
//         originLatitude: true,
//         originLongitude: true,
//         zoneId: true,
//         businessStatus: true,
//         requiredCouriers: true,
//         assignedCouriers: true,
//         isShareable: true,
//         logisticsStatus: true,
//         notes: true,
//         createdAt: true,
//         stops: {
//           orderBy: { sequence: 'asc' },
//           select: STOP_SUMMARY_SELECT,
//         },
//       },
//       orderBy: { createdAt: 'asc' },
//       skip,
//       take: limit,
//     });
//   }

//   /**
//    * 3. Despachos aceptados / disponibles para cadetes
//    */
//   async getAvailableDispatchesForCourier(filters: {
//     zoneId?: string;
//     limit?: number;
//     page?: number;
//   }) {
//     const limit = filters.limit || 50;
//     const page = filters.page || 1;
//     const skip = (page - 1) * limit;
//     const todayStart = this.getStartOfToday();

//     return this.prisma.deliveryCommandV2.findMany({
//       where: {
//         businessStatus: BusinessCommandStatusV2.DISPATCH_REQUESTED,
//         logisticsStatus: LogisticsCommandStatusV2.ACCEPTED,
//         createdAt: { gte: todayStart },
//         ...(filters.zoneId ? { zoneId: filters.zoneId } : {}),
//       },
//       select: {
//         id: true,
//         source: true,
//         businessId: true,
//         logisticsOriginId: true,
//         orderId: true,
//         originName: true,
//         originAddress: true,
//         originLatitude: true,
//         originLongitude: true,
//         zoneId: true,
//         requiredCouriers: true,
//         assignedCouriers: true,
//         isShareable: true,
//         businessStatus: true,
//         logisticsStatus: true,
//         notes: true,
//         createdAt: true,
//         stops: {
//           where: {
//             activeCourierId: null,
//             status: {
//               in: [
//                 DeliveryStopStatus.PENDING,
//                 DeliveryStopStatus.PENDING_DESTINATION,
//               ],
//             },
//           },
//           orderBy: { sequence: 'asc' },
//           select: STOP_SUMMARY_SELECT,
//         },
//       },
//       orderBy: { createdAt: 'asc' },
//       skip,
//       take: limit,
//     });
//   }

//   /**
//    * Paradas activas asignadas a un cadete específico (lectura directa por índice).
//    */
//   async getCourierActiveStops(courierId: string) {
//     return this.prisma.deliveryStop.findMany({
//       where: {
//         activeCourierId: courierId,
//         status: {
//           in: [
//             DeliveryStopStatus.ASSIGNED,
//             DeliveryStopStatus.ACCEPTED,
//             DeliveryStopStatus.PICKED_UP,
//           ],
//         },
//       },
//       select: {
//         id: true,
//         commandId: true,
//         routeId: true,
//         sequence: true,
//         destinationAddress: true,
//         destinationLatitude: true,
//         destinationLongitude: true,
//         distanceKm: true,
//         quotedCost: true,
//         paymentAmount: true,
//         notes: true,
//         status: true,
//         pickedUpAt: true,
//         createdAt: true,
//         command: {
//           select: {
//             id: true,
//             source: true,
//             originName: true,
//             originAddress: true,
//             originLatitude: true,
//             originLongitude: true,
//             notes: true,
//           },
//         },
//       },
//       orderBy: [{ routeId: 'asc' }, { sequence: 'asc' }, { createdAt: 'asc' }],
//     });
//   }

//   /**
//    * Sincronización incremental del estado actual de los comandos logísticos.
//    */
//   async getBusinessUpdates(businessId: string, lastSyncAt?: Date) {
//     return this.prisma.deliveryCommandV2.findMany({
//       where: {
//         businessId,
//         businessStatus: {
//           notIn: [
//             BusinessCommandStatusV2.COMPLETED,
//             BusinessCommandStatusV2.CANCELLED,
//           ],
//         },
//         logisticsStatus: {
//           notIn: [
//             LogisticsCommandStatusV2.COMPLETED,
//             LogisticsCommandStatusV2.REJECTED,
//           ],
//         },
//         ...(lastSyncAt
//           ? {
//               updatedAt: {
//                 gt: lastSyncAt,
//               },
//             }
//           : {}),
//       },
//       select: {
//         id: true,
//         source: true,
//         businessId: true,
//         logisticsOriginId: true,
//         orderId: true,
//         originName: true,
//         originAddress: true,
//         originLatitude: true,
//         originLongitude: true,
//         zoneId: true,
//         requiredCouriers: true,
//         assignedCouriers: true,
//         isShareable: true,
//         notes: true,
//         businessStatus: true,
//         logisticsStatus: true,
//         createdAt: true,
//         updatedAt: true,
//         stops: {
//           orderBy: { sequence: 'asc' },
//           select: STOP_SUMMARY_SELECT,
//         },
//       },
//       orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
//     });
//   }

//   /**
//    * Búsqueda general con filtros y paginación para la V2
//    */
//   async findMany(filters: {
//     page?: number;
//     limit?: number;
//     source?: CommandSource;
//     businessStatus?: BusinessCommandStatusV2;
//     logisticsStatus?: LogisticsCommandStatusV2;
//     businessId?: string;
//     logisticsOriginId?: string;
//     orderId?: string;
//     zoneId?: string;
//     from?: Date;
//     to?: Date;
//   }) {
//     const page = filters.page ?? 1;
//     const limit = filters.limit ?? 50;

//     const where: Prisma.DeliveryCommandV2WhereInput = {};

//     if (filters.source) {
//       where.source = filters.source;
//     }

//     if (filters.businessStatus) {
//       where.businessStatus = filters.businessStatus;
//     }

//     if (filters.logisticsStatus) {
//       where.logisticsStatus = filters.logisticsStatus;
//     }

//     if (filters.businessId) {
//       where.businessId = filters.businessId;
//     }

//     if (filters.logisticsOriginId) {
//       where.logisticsOriginId = filters.logisticsOriginId;
//     }

//     if (filters.orderId) {
//       where.orderId = filters.orderId;
//     }

//     if (filters.zoneId) {
//       where.zoneId = filters.zoneId;
//     }

//     if (filters.from || filters.to) {
//       where.createdAt = {};

//       if (filters.from) {
//         where.createdAt.gte = filters.from;
//       }

//       if (filters.to) {
//         where.createdAt.lte = filters.to;
//       }
//     }

//     const [items, total] = await this.prisma.$transaction([
//       this.prisma.deliveryCommandV2.findMany({
//         where,
//         include: {
//           logisticsOrigin: {
//             select: {
//               id: true,
//               name: true,
//               phone: true,
//               address: true,
//             },
//           },
//           stops: {
//             orderBy: { sequence: 'asc' },
//             select: STOP_SUMMARY_SELECT,
//           },
//         },
//         orderBy: {
//           createdAt: 'asc',
//         },
//         skip: (page - 1) * limit,
//         take: limit,
//       }),

//       this.prisma.deliveryCommandV2.count({
//         where,
//       }),
//     ]);

//     return {
//       data: items,
//       pagination: {
//         page,
//         limit,
//         total,
//         totalPages: Math.ceil(total / limit),
//         hasNextPage: page * limit < total,
//         hasPreviousPage: page > 1,
//       },
//     };
//   }
// }