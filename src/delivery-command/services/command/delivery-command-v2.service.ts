// import {
//   Injectable,
//   BadRequestException,
//   NotFoundException,
// } from '@nestjs/common';

// import { PrismaService } from 'src/prisma/prisma.service';

// import {
//   ActorType,
//   BusinessCommandStatusV2,
//   CommandSource,
//   DeliveryStopStatus,
//   LogisticsCommandStatusV2,
//   StopAssignmentStatus,
// } from '@prisma/client';

// import {
//   CreateDeliveryCommandDtoV2,
//   CreateDeliveryStopDto,
// } from 'src/delivery-command/dtos/request/create-delivery-command-v2.dto';

// import { EventPublisherService } from 'src/realtime/services/event-publisher.service';
// import {
//   BUSINESS_REALTIME_ROOMS,
//   REALTIME_ROOMS,
// } from 'src/realtime/rooms/realtime-room.types';
// import {
//   BUSINESS_EVENTS,
//   BusinessEventType,
//   DELIVERY_EVENTS,
// } from 'src/realtime/contracts/realtime-event.contract';

// const COMMAND_FULL_INCLUDE = {
//   logisticsOrigin: true,
//   stops: {
//     orderBy: { createdAt: 'asc' as const },
//     include: {
//       activeCourier: {
//         select: {
//           id: true,
//           fullName: true,
//           phone: true,
//           vehicleType: true,
//         },
//       },
//       assignments: {
//         orderBy: { assignedAt: 'desc' as const },
//         include: {
//           courier: {
//             select: {
//               id: true,
//               fullName: true,
//               phone: true,
//               vehicleType: true,
//             },
//           },
//         },
//       },
//     },
//   },
// };

// @Injectable()
// export class DeliveryCommandsV2Service {
//   constructor(
//     private readonly prisma: PrismaService,
//     private readonly eventPublisher: EventPublisherService,
//   ) {}

//   // --------------------------------------------------
//   // REALTIME HELPERS
//   // --------------------------------------------------

//   private publishCreated(command: unknown) {
//     this.eventPublisher.emitToRoom(
//       REALTIME_ROOMS.DELIVERY_OPERATIONS,
//       DELIVERY_EVENTS.DELIVERY_COMMAND_CREATED,
//       command,
//     );
//   }

//   private publishUpdated(command: unknown) {
//     this.eventPublisher.emitToRoom(
//       REALTIME_ROOMS.DELIVERY_OPERATIONS,
//       DELIVERY_EVENTS.DELIVERY_COMMAND_UPDATED,
//       command,
//     );
//   }

//   private emitBusinessEvent(
//     businessId: string | null | undefined,
//     event: BusinessEventType,
//     payload: unknown,
//   ) {
//     if (businessId) {
//       this.eventPublisher.emitToRoom(
//         BUSINESS_REALTIME_ROOMS.operations(businessId),
//         event,
//         payload,
//       );
//     }
//   }

//   private buildStopCreateData(
//     stop: CreateDeliveryStopDto,
//     sequence: number,
//     fallbackNotes?: string | null,
//   ) {
//     const cleanAddress = stop.destinationAddress?.trim() || null;
//     return {
//       sequence,
//       destinationAddress: cleanAddress,
//       destinationLatitude: stop.destinationLatitude ?? null,
//       destinationLongitude: stop.destinationLongitude ?? null,
//       distanceKm: stop.distanceKm ?? null,
//       quotedCost: stop.quotedCost ?? null,
//       paymentAmount: stop.paymentAmount ?? null,
//       notes: stop.notes ?? fallbackNotes ?? null,
//       status: cleanAddress
//         ? DeliveryStopStatus.PENDING
//         : DeliveryStopStatus.PENDING_DESTINATION,
//     };
//   }

//   // --------------------------------------------------
//   // CREATE / QUOTE / DISPATCH
//   // --------------------------------------------------

//   async create(dto: CreateDeliveryCommandDtoV2) {
//     const initialBusinessStatus =
//       dto.action === 'DISPATCH'
//         ? BusinessCommandStatusV2.DISPATCH_REQUESTED
//         : dto.action === 'QUOTE'
//           ? BusinessCommandStatusV2.QUOTE_REQUESTED
//           : BusinessCommandStatusV2.PENDING;

//     const rawStops: CreateDeliveryStopDto[] =
//       dto.stops && dto.stops.length > 0
//         ? dto.stops
//         : Array.from(
//             { length: Math.max(1, dto.requiredCouriers ?? 1) },
//             (_, idx) =>
//               idx === 0
//                 ? {
//                     destinationAddress: dto.destinationAddress,
//                     destinationLatitude: dto.destinationLatitude,
//                     destinationLongitude: dto.destinationLongitude,
//                     distanceKm: dto.distanceKm,
//                     quotedCost: dto.quotedCost,
//                     paymentAmount: dto.paymentAmount,
//                     notes: dto.notes,
//                   }
//                 : { notes: dto.notes },
//           );

//     const requiredCouriers = Math.max(1, dto.requiredCouriers ?? rawStops.length);

//     try {
//       let originSnapshot = {
//         originName: dto.originName ?? null,
//         originAddress: dto.originAddress ?? null,
//         originLatitude: dto.originLatitude ?? null,
//         originLongitude: dto.originLongitude ?? null,
//         zoneId: dto.zoneId ?? null,
//       };

//       // si no es un negocio que usa hunay-business
//       if (dto.logisticsOriginId) {
//         const origin = await this.prisma.logisticsOrigin.findUnique({
//           where: { id: dto.logisticsOriginId },
//         });
//         if (!origin) {
//           throw new NotFoundException('Logistics origin not found');
//         }
//         originSnapshot = {
//           originName: origin.name,
//           originAddress: origin.address,
//           originLatitude: origin.latitude,
//           originLongitude: origin.longitude,
//           zoneId: origin.zoneId ?? dto.zoneId ?? null,
//         };
//       }

//       const result = await this.prisma.$transaction(async (tx) => {
//         if (dto.orderId && dto.businessId) {
//           const existingCommand = await tx.deliveryCommandV2.findFirst({
//             where: {
//               businessId: dto.businessId,
//               orderId: dto.orderId,
//             },
//             include: { stops: { orderBy: { createdAt: 'asc' } } },
//           });

//           if (existingCommand) {
//             await tx.deliveryCommandV2.update({
//               where: { id: existingCommand.id },
//               data: {
//                 businessStatus: initialBusinessStatus,
//                 logisticsStatus:
//                   dto.action === 'DISPATCH'
//                     ? LogisticsCommandStatusV2.PENDING
//                     : undefined,
//                 notes: dto.notes ?? existingCommand.notes,
//                 requiredCouriers,
//                 isShareable: dto.isShareable ?? existingCommand.isShareable,
//               },
//             });

//             const firstIncoming = rawStops[0];
//             const firstExisting = existingCommand.stops[0];

//             if (firstIncoming && firstExisting) {
//               const cleanAddress =
//                 firstIncoming.destinationAddress?.trim() ||
//                 firstExisting.destinationAddress;

//               await tx.deliveryStop.update({
//                 where: { id: firstExisting.id },
//                 data: {
//                   destinationAddress: cleanAddress,
//                   destinationLatitude:
//                     firstIncoming.destinationLatitude ??
//                     firstExisting.destinationLatitude,
//                   destinationLongitude:
//                     firstIncoming.destinationLongitude ??
//                     firstExisting.destinationLongitude,
//                   distanceKm:
//                     firstIncoming.distanceKm ?? firstExisting.distanceKm,
//                   quotedCost:
//                     firstIncoming.quotedCost ?? firstExisting.quotedCost,
//                   paymentAmount:
//                     firstIncoming.paymentAmount ?? firstExisting.paymentAmount,
//                   notes: firstIncoming.notes ?? firstExisting.notes,
//                   status: cleanAddress
//                     ? DeliveryStopStatus.PENDING
//                     : firstExisting.status,
//                 },
//               });
//             }

//             const updated = await tx.deliveryCommandV2.findUnique({
//               where: { id: existingCommand.id },
//               include: COMMAND_FULL_INCLUDE,
//             });

//             return { command: updated, wasCreated: false };
//           }
//         }

//         const stopsData = rawStops.map((stop, idx) =>
//           this.buildStopCreateData(stop, idx + 1, dto.notes),
//         );

//         const created = await tx.deliveryCommandV2.create({
//           data: {
//             source:
//               dto.source ??
//               (dto.businessId
//                 ? CommandSource.BUSINESS_APP
//                 : CommandSource.LOGISTICS_PANEL),
//             businessId: dto.businessId ?? null,
//             logisticsOriginId: dto.logisticsOriginId ?? null,
//             orderId: dto.orderId ?? null,
//             businessStatus: initialBusinessStatus,
//             logisticsStatus: LogisticsCommandStatusV2.PENDING,
//             ...originSnapshot,
//             notes: dto.notes ?? null,
//             requiredCouriers,
//             assignedCouriers: 0,
//             isShareable: dto.isShareable ?? true,
//             stops: {
//               createMany: {
//                 data: stopsData,
//               },
//             },
//           },
//           include: COMMAND_FULL_INCLUDE,
//         });

//         return { command: created, wasCreated: true };
//       });

//       const { command, wasCreated } = result;

//       if (wasCreated) {
//         this.publishCreated(command);
//         this.emitBusinessEvent(
//           dto.businessId,
//           BUSINESS_EVENTS.BUSINESS_CREATE_COMMAND,
//           command,
//         );
//       } else {
//         this.publishUpdated(command);
//         const specificEvent =
//           dto.action === 'QUOTE'
//             ? BUSINESS_EVENTS.BUSINESS_QUOTE_COMMAND
//             : BUSINESS_EVENTS.BUSINESS_UPDATED;
//         this.emitBusinessEvent(dto.businessId, specificEvent, command);
//       }

//       return command;
//     } catch (error) {
//       if (error instanceof NotFoundException) throw error;
//       console.error(error);
//       throw new BadRequestException(
//         'Error creating/updating delivery command V2',
//       );
//     }
//   }

//   // --------------------------------------------------
//   // DELETE
//   // --------------------------------------------------

//   async deleteAll() {
//     return this.prisma.deliveryCommandV2.deleteMany();
//   }

//   async deleteToday() {
//     const startOfDay = new Date();
//     startOfDay.setHours(0, 0, 0, 0);

//     const endOfDay = new Date();
//     endOfDay.setHours(23, 59, 59, 999);

//     return this.prisma.deliveryCommandV2.deleteMany({
//       where: {
//         createdAt: {
//           gte: startOfDay,
//           lte: endOfDay,
//         },
//       },
//     });
//   }

//   // --------------------------------------------------
//   // CANCEL (Comando completo o paradas individuales)
//   // --------------------------------------------------

//   async cancelByBusiness(businessId: string, orderId: string) {
//     const command = await this.prisma.deliveryCommandV2.findFirst({
//       where: { businessId, orderId },
//     });

//     if (!command) {
//       throw new NotFoundException(
//         'Delivery command not found for cancellation',
//       );
//     }

//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const now = new Date();

//       await tx.deliveryStop.updateMany({
//         where: {
//           commandId: command.id,
//           status: {
//             notIn: [DeliveryStopStatus.DELIVERED, DeliveryStopStatus.CANCELLED],
//           },
//         },
//         data: {
//           status: DeliveryStopStatus.CANCELLED,
//           cancelledAt: now,
//           activeCourierId: null,
//         },
//       });

//       await tx.stopAssignment.updateMany({
//         where: {
//           stop: { commandId: command.id },
//           status: {
//             in: [StopAssignmentStatus.ASSIGNED, StopAssignmentStatus.ACCEPTED],
//           },
//         },
//         data: {
//           status: StopAssignmentStatus.RELEASED,
//           releaseReason: 'CANCELLED_BY_BUSINESS',
//           releasedAt: now,
//         },
//       });

//       return tx.deliveryCommandV2.update({
//         where: { id: command.id },
//         data: {
//           businessStatus: BusinessCommandStatusV2.CANCELLED,
//           logisticsStatus: LogisticsCommandStatusV2.REJECTED,
//           assignedCouriers: 0,
//         },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_CANCEL_COMMAND,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   async cancelStop(stopId: string, reason?: string) {
//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const stop = await tx.deliveryStop.findUnique({
//         where: { id: stopId },
//       });

//       if (!stop) {
//         throw new NotFoundException('Delivery stop not found');
//       }

//       if (stop.status === DeliveryStopStatus.DELIVERED) {
//         throw new BadRequestException(
//           'No se puede cancelar una parada ya entregada',
//         );
//       }

//       const now = new Date();

//       await tx.deliveryStop.update({
//         where: { id: stopId },
//         data: {
//           status: DeliveryStopStatus.CANCELLED,
//           cancelledAt: now,
//           activeCourierId: null,
//         },
//       });

//       if (stop.activeCourierId) {
//         await tx.stopAssignment.updateMany({
//           where: {
//             stopId,
//             courierId: stop.activeCourierId,
//             status: {
//               in: [StopAssignmentStatus.ASSIGNED, StopAssignmentStatus.ACCEPTED],
//             },
//           },
//           data: {
//             status: StopAssignmentStatus.RELEASED,
//             releaseReason: reason ?? 'STOP_CANCELLED',
//             releasedAt: now,
//           },
//         });
//       }

//       const remainingStops = await tx.deliveryStop.findMany({
//         where: { commandId: stop.commandId },
//         select: { status: true, activeCourierId: true },
//       });

//       const allCancelled = remainingStops.every(
//         (s) => s.status === DeliveryStopStatus.CANCELLED,
//       );
//       const activeCount = remainingStops.filter((s) => s.activeCourierId).length;

//       return tx.deliveryCommandV2.update({
//         where: { id: stop.commandId },
//         data: {
//           assignedCouriers: activeCount,
//           ...(allCancelled && {
//             businessStatus: BusinessCommandStatusV2.CANCELLED,
//             logisticsStatus: LogisticsCommandStatusV2.REJECTED,
//           }),
//         },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_CANCEL_COMMAND,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // STOP DESTINATION & QUOTE
//   // --------------------------------------------------

//   async updateStopDestination(stopId: string, dto: CreateDeliveryStopDto) {
//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const stop = await tx.deliveryStop.findUnique({
//         where: { id: stopId },
//       });

//       if (!stop) {
//         throw new NotFoundException('Delivery stop not found');
//       }

//       const cleanAddress =
//         dto.destinationAddress?.trim() || stop.destinationAddress;
//       const nextStatus =
//         cleanAddress && stop.status === DeliveryStopStatus.PENDING_DESTINATION
//           ? DeliveryStopStatus.PENDING
//           : stop.status;

//       await tx.deliveryStop.update({
//         where: { id: stopId },
//         data: {
//           destinationAddress: cleanAddress,
//           destinationLatitude:
//             dto.destinationLatitude ?? stop.destinationLatitude,
//           destinationLongitude:
//             dto.destinationLongitude ?? stop.destinationLongitude,
//           distanceKm: dto.distanceKm ?? stop.distanceKm,
//           quotedCost: dto.quotedCost ?? stop.quotedCost,
//           paymentAmount: dto.paymentAmount ?? stop.paymentAmount,
//           notes: dto.notes ?? stop.notes,
//           status: nextStatus,
//         },
//       });

//       return tx.deliveryCommandV2.findUnique({
//         where: { id: stop.commandId },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand?.businessId,
//       BUSINESS_EVENTS.BUSINESS_UPDATED,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // GENERIC UPDATE
//   // --------------------------------------------------

//   async update(
//     id: string,
//     updateData: {
//       businessStatus?: BusinessCommandStatusV2;
//       logisticsStatus?: LogisticsCommandStatusV2;
//       externalId?: string;
//       failureReason?: string;
//       requiredCouriers?: number;
//       assignedCouriers?: number;
//       isShareable?: boolean;
//       notes?: string;
//     },
//   ) {
//     const updatedCommand = await this.prisma.deliveryCommandV2.update({
//       where: { id },
//       data: updateData,
//       include: COMMAND_FULL_INCLUDE,
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_UPDATED,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // FINISHED
//   // --------------------------------------------------

//   async updateFinished(businessId: string, orderId: string) {
//     const command = await this.prisma.deliveryCommandV2.findFirst({
//       where: { businessId, orderId },
//     });

//     if (!command) {
//       throw new NotFoundException('Delivery command not found to finish');
//     }

//     return this.completeCommandById(command.id);
//   }

//   async updateFinishedManual(businessId: string, id: string) {
//     const command = await this.prisma.deliveryCommandV2.findFirst({
//       where: { businessId, id },
//     });

//     if (!command) {
//       throw new NotFoundException('Delivery command not found to finish');
//     }

//     return this.completeCommandById(command.id);
//   }

//   private async completeCommandById(commandId: string) {
//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const now = new Date();

//       await tx.deliveryStop.updateMany({
//         where: {
//           commandId,
//           status: {
//             notIn: [DeliveryStopStatus.DELIVERED, DeliveryStopStatus.CANCELLED],
//           },
//         },
//         data: {
//           status: DeliveryStopStatus.DELIVERED,
//           deliveredAt: now,
//           activeCourierId: null,
//         },
//       });

//       await tx.stopAssignment.updateMany({
//         where: {
//           stop: { commandId },
//           status: {
//             in: [StopAssignmentStatus.ASSIGNED, StopAssignmentStatus.ACCEPTED],
//           },
//         },
//         data: {
//           status: StopAssignmentStatus.COMPLETED,
//         },
//       });

//       return tx.deliveryCommandV2.update({
//         where: { id: commandId },
//         data: {
//           businessStatus: BusinessCommandStatusV2.COMPLETED,
//           logisticsStatus: LogisticsCommandStatusV2.COMPLETED,
//           assignedCouriers: 0,
//         },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_FINISHED_COMMAND,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // BASE: QUOTE (Sobre una parada específica)
//   // --------------------------------------------------

//   async baseQuoteOrder(stopId: string, quotedCost: number) {
//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const stop = await tx.deliveryStop.update({
//         where: { id: stopId },
//         data: { quotedCost },
//       });

//       return tx.deliveryCommandV2.update({
//         where: { id: stop.commandId },
//         data: { logisticsStatus: LogisticsCommandStatusV2.QUOTED },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_QUOTE_COMMAND,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // BASE: ACCEPT DISPATCH
//   // --------------------------------------------------

//   async baseAcceptDispatch(id: string) {
//     const updatedCommand = await this.prisma.deliveryCommandV2.update({
//       where: { id },
//       data: { logisticsStatus: LogisticsCommandStatusV2.ACCEPTED },
//       include: COMMAND_FULL_INCLUDE,
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_ACCEPT_COMMAND,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // BASE: DESTINATION COORDINATES (Sobre una parada)
//   // --------------------------------------------------

//   async baseSaveDestinationCoords(
//     stopId: string,
//     dto: {
//       destinationAddress: string;
//       destinationLatitude: number;
//       destinationLongitude: number;
//       distanceKm?: number;
//     },
//   ) {
//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const stop = await tx.deliveryStop.findUnique({
//         where: { id: stopId },
//       });

//       if (!stop) {
//         throw new NotFoundException('Delivery stop not found');
//       }

//       await tx.deliveryStop.update({
//         where: { id: stopId },
//         data: {
//           destinationAddress: dto.destinationAddress,
//           destinationLatitude: dto.destinationLatitude,
//           destinationLongitude: dto.destinationLongitude,
//           ...(dto.distanceKm !== undefined && { distanceKm: dto.distanceKm }),
//           status:
//             stop.status === DeliveryStopStatus.PENDING_DESTINATION
//               ? DeliveryStopStatus.PENDING
//               : stop.status,
//         },
//       });

//       return tx.deliveryCommandV2.findUnique({
//         where: { id: stop.commandId },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand?.businessId,
//       BUSINESS_EVENTS.BUSINESS_UPDATED,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // BASE: IN TRANSIT / COMPLETED
//   // --------------------------------------------------

//   async baseSetInTransit(id: string) {
//     const updatedCommand = await this.prisma.deliveryCommandV2.update({
//       where: { id },
//       data: { logisticsStatus: LogisticsCommandStatusV2.IN_TRANSIT },
//       include: COMMAND_FULL_INCLUDE,
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_IN_TRANSIT_COMMAND,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   async baseSetComplet(id: string) {
//     return this.completeCommandById(id);
//   }

//   // --------------------------------------------------
//   // BASE: ASSIGN COURIER TO STOP (Atómico y anti-race)
//   // --------------------------------------------------

//   async assignCourierToStop(
//     stopId: string,
//     courierId: string,
//     assignedByType: ActorType = ActorType.DISPATCHER,
//     assignedById?: string,
//   ) {
//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const stop = await tx.deliveryStop.findUnique({
//         where: { id: stopId },
//         include: { command: true },
//       });

//       if (!stop) {
//         throw new NotFoundException('Delivery stop not found');
//       }

//       if (
//         stop.command.businessStatus === BusinessCommandStatusV2.CANCELLED ||
//         stop.status === DeliveryStopStatus.CANCELLED
//       ) {
//         throw new BadRequestException('El envío fue cancelado');
//       }

//       const courier = await tx.courier.findUnique({
//         where: { id: courierId },
//         select: { id: true, status: true, isAvailable: true },
//       });

//       if (!courier || courier.status !== 'ACTIVE' || !courier.isAvailable) {
//         throw new BadRequestException('El cadete no está disponible');
//       }

//       const claimed = await tx.deliveryStop.updateMany({
//         where: {
//           id: stopId,
//           activeCourierId: null,
//           status: {
//             in: [
//               DeliveryStopStatus.PENDING,
//               DeliveryStopStatus.PENDING_DESTINATION,
//             ],
//           },
//         },
//         data: {
//           activeCourierId: courierId,
//           status: DeliveryStopStatus.ASSIGNED,
//         },
//       });

//       if (claimed.count === 0) {
//         throw new BadRequestException(
//           'Esta parada ya fue asignada o no está disponible',
//         );
//       }

//       await tx.stopAssignment.create({
//         data: {
//           stopId,
//           courierId,
//           status: StopAssignmentStatus.ASSIGNED,
//           assignedByType,
//           assignedById: assignedById ?? null,
//         },
//       });

//       await tx.courier.update({
//         where: { id: courierId },
//         data: { isAvailable: false },
//       });

//       const allStops = await tx.deliveryStop.findMany({
//         where: { commandId: stop.commandId },
//         select: { activeCourierId: true, status: true },
//       });

//       const assignedCount = allStops.filter((s) => s.activeCourierId).length;
//       const nonCancelledCount = allStops.filter(
//         (s) => s.status !== DeliveryStopStatus.CANCELLED,
//       ).length;

//       const nextLogisticsStatus =
//         assignedCount >= nonCancelledCount && nonCancelledCount > 0
//           ? LogisticsCommandStatusV2.ASSIGNED
//           : stop.command.logisticsStatus;

//       return tx.deliveryCommandV2.update({
//         where: { id: stop.commandId },
//         data: {
//           assignedCouriers: assignedCount,
//           logisticsStatus: nextLogisticsStatus,
//         },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);
//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       BUSINESS_EVENTS.BUSINESS_ASSIGN_COMMAND,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }

//   // --------------------------------------------------
//   // COURIER PROGRESS ON STOP (Aceptar / Retirado / Entregado / Liberado)
//   // --------------------------------------------------

//   async updateStopProgress(
//     stopId: string,
//     courierId: string,
//     status: DeliveryStopStatus,
//     releaseReason?: string,
//   ) {
//     const updatedCommand = await this.prisma.$transaction(async (tx) => {
//       const stop = await tx.deliveryStop.findUnique({
//         where: { id: stopId },
//       });

//       if (!stop) {
//         throw new NotFoundException('Delivery stop not found');
//       }

//       if (stop.activeCourierId !== courierId) {
//         throw new BadRequestException(
//           'Este envío ya no está asignado a este cadete',
//         );
//       }

//       const now = new Date();

//       if (status === DeliveryStopStatus.CANCELLED) {
//         await tx.deliveryStop.update({
//           where: { id: stopId },
//           data: {
//             status: DeliveryStopStatus.CANCELLED,
//             cancelledAt: now,
//             activeCourierId: null,
//           },
//         });

//         await tx.stopAssignment.updateMany({
//           where: {
//             stopId,
//             courierId,
//             status: {
//               in: [StopAssignmentStatus.ASSIGNED, StopAssignmentStatus.ACCEPTED],
//             },
//           },
//           data: {
//             status: StopAssignmentStatus.RELEASED,
//             releaseReason: releaseReason ?? 'RELEASED_BY_COURIER',
//             releasedAt: now,
//           },
//         });
//       } else {
//         await tx.deliveryStop.update({
//           where: { id: stopId },
//           data: {
//             status,
//             ...(status === DeliveryStopStatus.PICKED_UP && { pickedUpAt: now }),
//             ...(status === DeliveryStopStatus.DELIVERED && {
//               deliveredAt: now,
//               activeCourierId: null,
//             }),
//             ...(status === DeliveryStopStatus.FAILED && {
//               activeCourierId: null,
//             }),
//           },
//         });

//         await tx.stopAssignment.updateMany({
//           where: {
//             stopId,
//             courierId,
//             status: {
//               in: [StopAssignmentStatus.ASSIGNED, StopAssignmentStatus.ACCEPTED],
//             },
//           },
//           data: {
//             ...(status === DeliveryStopStatus.ACCEPTED && {
//               status: StopAssignmentStatus.ACCEPTED,
//               acceptedAt: now,
//             }),
//             ...(status === DeliveryStopStatus.DELIVERED && {
//               status: StopAssignmentStatus.COMPLETED,
//             }),
//             ...(status === DeliveryStopStatus.FAILED && {
//               status: StopAssignmentStatus.RELEASED,
//               releaseReason: releaseReason ?? 'DELIVERY_FAILED',
//               releasedAt: now,
//             }),
//           },
//         });
//       }

//       const stillHasActiveStops = await tx.deliveryStop.count({
//         where: {
//           activeCourierId: courierId,
//           status: {
//             in: [
//               DeliveryStopStatus.ASSIGNED,
//               DeliveryStopStatus.ACCEPTED,
//               DeliveryStopStatus.PICKED_UP,
//             ],
//           },
//         },
//       });

//       if (stillHasActiveStops === 0) {
//         await tx.courier.update({
//           where: { id: courierId },
//           data: { isAvailable: true },
//         });
//       }

//       const commandStops = await tx.deliveryStop.findMany({
//         where: { commandId: stop.commandId },
//         select: { status: true, activeCourierId: true },
//       });

//       const activeCouriersCount = commandStops.filter(
//         (s) => s.activeCourierId,
//       ).length;
//       const allResolved = commandStops.every((s) =>
//         [
//           DeliveryStopStatus.DELIVERED,
//           DeliveryStopStatus.CANCELLED,
//           DeliveryStopStatus.FAILED,
//         ].includes(s.status),
//       );
//       const anyPickedUp = commandStops.some(
//         (s) =>
//           s.status === DeliveryStopStatus.PICKED_UP ||
//           s.status === DeliveryStopStatus.DELIVERED,
//       );

//       let nextLogisticsStatus: LogisticsCommandStatusV2 | undefined;
//       let nextBusinessStatus: BusinessCommandStatusV2 | undefined;

//       if (allResolved) {
//         nextLogisticsStatus = LogisticsCommandStatusV2.COMPLETED;
//         nextBusinessStatus = BusinessCommandStatusV2.COMPLETED;
//       } else if (anyPickedUp) {
//         nextLogisticsStatus = LogisticsCommandStatusV2.IN_TRANSIT;
//       }

//       return tx.deliveryCommandV2.update({
//         where: { id: stop.commandId },
//         data: {
//           assignedCouriers: activeCouriersCount,
//           ...(nextLogisticsStatus && { logisticsStatus: nextLogisticsStatus }),
//           ...(nextBusinessStatus && { businessStatus: nextBusinessStatus }),
//         },
//         include: COMMAND_FULL_INCLUDE,
//       });
//     });

//     this.publishUpdated(updatedCommand);

//     const businessEvent =
//       status === DeliveryStopStatus.PICKED_UP
//         ? BUSINESS_EVENTS.BUSINESS_IN_TRANSIT_COMMAND
//         : updatedCommand.businessStatus === BusinessCommandStatusV2.COMPLETED
//           ? BUSINESS_EVENTS.BUSINESS_COMPLETE_COMMAND
//           : BUSINESS_EVENTS.BUSINESS_UPDATED;

//     this.emitBusinessEvent(
//       updatedCommand.businessId,
//       businessEvent,
//       updatedCommand,
//     );

//     return updatedCommand;
//   }
// }