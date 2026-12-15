import { CancelDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/cancel-delivery-stop.input';
import { FailDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/fail-delivery-stop.input';
import { PickupDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/pickup-delivery-stop.input';

import {
  AcceptDeliveryStopInput,
  DeliverDeliveryStopInput,
  UpdateDeliveryStopDestinationService,
  UpdateDeliveryStopStatusService,
} from 'src/cores/delivery-stop-core/public';

import { DeliveryCreationTransactionPort } from 'src/infrastructure/persistence/prisma/delivery/repositories/delivery-creation-transaction.port';
import { PrismaDeliveryAssignmentRepository } from 'src/infrastructure/persistence/prisma/delivery/repositories/prisma-delivery-assignment.repository';

import {
  DELIVERY_EVENTS,
  LOGISTICS_ORIGIN_EVENTS,
} from 'src/realtime/contracts/realtime-event.contract';

import { NodeGateway } from 'src/realtime/gatways/node.gateway';
import { LogisticsOriginGateway } from 'src/realtime/gatways/logistics-origin.gateway';

import { UpdateDeliveryStopDestinationDto } from './dto/update-delivery-stop-destination.input';

type DeliveryStopStatusUpdateSignal = {
  stopId: string;
  logisticsOriginId: string | null;
  commandId: string;
  newStatus: string;
};

export class DeliveryStopWorkflow {
  constructor(
    private readonly transaction: DeliveryCreationTransactionPort,
    private readonly nodeGateway: NodeGateway,
    private readonly repo: PrismaDeliveryAssignmentRepository,
    private readonly logisticsOriginGateway: LogisticsOriginGateway,
  ) {}

  async updateDeliveryStopDestination(dto: UpdateDeliveryStopDestinationDto) {
    const { commandId, ...serviceInput } = dto;

    const { signal } = await this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopDestinationService(
        repositories.stopRepository,
      );

      const updatedSignal = await service.update(serviceInput);

      return { signal: updatedSignal };
    });

    await this.publishDestinationUpdate({
      dto,
      commandId,
    });

    return { signal };
  }

  private async publishDestinationUpdate(params: {
    dto: UpdateDeliveryStopDestinationDto;
    commandId: string;
  }): Promise<void> {
    const { dto, commandId } = params;

    try {
      const context = await this.repo.getRealtimeContextByCommand({
        commandId,
        stopId: dto.stopId,
        deliveryCompanyId: dto.deliveryCompanyId,
      });

      if (!context) {
        console.warn(
          `[WS] Comando ${commandId} no encontrado al publicar actualización de stop ${dto.stopId}`,
        );
        return;
      }

      // Una parada asignada no debe generar una actualización
      // para todos los cadetes del nodo.
      if (context.isStopAssigned) {
        return;
      }

      if (!context.nodeId) {
        console.warn(
          `[WS] Comando ${commandId} sin nodeId; no se emite al nodo`,
        );
        return;
      }

      const payload = {
        commandId,
        stopId: dto.stopId,
        deliveryCompanyId: dto.deliveryCompanyId,
        nodeId: context.nodeId,
        destinationAddress: dto.address,
        destinationLatitude: dto.latitude ?? null,
        destinationLongitude: dto.longitude ?? null,
        distanceKm: dto.distanceKm,
        quotedCost: dto.quotedCost,
        paymentAmount: dto.paymentAmount,
        notes: dto.notes,
        stopNotes: dto.notes,
        updatedByType: dto.actorType,
        updatedById: dto.actorId ?? null,
        reason: dto.reason ?? null,
      };

      const originPayload = {
        commandId,
        stopId: dto.stopId,

        destination: {
          address: dto.address,
          latitude: dto.latitude ?? null,
          longitude: dto.longitude ?? null,
        },

        distanceKm: dto.distanceKm,
        quotedCost: dto.quotedCost,
        paymentAmount: dto.paymentAmount,
        notes: dto.notes,
      };

      this.nodeGateway.emitToNode(
        context.nodeId,
        DELIVERY_EVENTS.DELIVERY_COMMAND_UPDATED,
        payload,
      );

      if (context.logisticsOriginId) {
        this.logisticsOriginGateway.emitToLogisticsOrigin(
          context.logisticsOriginId,
          LOGISTICS_ORIGIN_EVENTS.STOP_DESTINATION_UPDATED,
          originPayload,
        );
      }
    } catch (error) {
      console.error(
        `[WS] Error al publicar actualización de stop ${dto.stopId} (commandId=${commandId}):`,
        error,
      );
    }
  }

  private async publishStatusUpdate(
    signal: DeliveryStopStatusUpdateSignal,
  ): Promise<void> {
    if (!signal.logisticsOriginId) {
      return;
    }

    try {
      this.logisticsOriginGateway.emitToLogisticsOrigin(
        signal.logisticsOriginId,
        LOGISTICS_ORIGIN_EVENTS.STOP_STATUS_UPDATED,
        {
          stopId: signal.stopId,
          commandId: signal.commandId,
          newStatus: signal.newStatus,
        },
      );
    } catch (error) {
      console.error(
        `[WS] Error al publicar actualización de estado del stop ${signal.stopId}:`,
        error,
      );
    }
  }

  async accept(input: AcceptDeliveryStopInput) {
    const result = await this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      return service.accept(input);
    });

    if (!result.success) {
      return result;
    }

    await this.publishStatusUpdate(result.data.signal);

    return result;
  }

  async pickup(input: PickupDeliveryStopInput) {
    const result = await this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      return service.pickup(input);
    });

    if (!result.success) {
      return result;
    }

    await this.publishStatusUpdate(result.data.signal);

    return result;
  }

  async completed(input: DeliverDeliveryStopInput) {
    const result = await this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      return service.deliver(input);
    });

    if (!result.success) {
      return result;
    }

    await this.publishStatusUpdate(result.data.signal);

    // Falta resolver el commandId real antes de actualizar
    // el estado logístico del DeliveryCommand.

    return result;
  }

  async fail(input: FailDeliveryStopInput) {
    const result = await this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      return service.fail(input);
    });

    if (!result.success) {
      return result;
    }

    await this.publishStatusUpdate(result.data.signal);

    return result;
  }

  async cancel(input: CancelDeliveryStopInput) {
    const result = await this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      return service.cancel(input);
    });

    if (!result.success) {
      return result;
    }

    await this.publishStatusUpdate(result.data.signal);

    return result;
  }
}
