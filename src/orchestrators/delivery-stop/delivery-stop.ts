import { CancelDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/cancel-delivery-stop.input';
import { FailDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/fail-delivery-stop.input';
import { PickupDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/pickup-delivery-stop.input';
import {
  AcceptDeliveryStopInput,
  DeliverDeliveryStopInput,
  UpdateDeliveryStopDestinationInput,
  UpdateDeliveryStopDestinationService,
  UpdateDeliveryStopStatusService,
} from 'src/cores/delivery-stop-core/public';

import { DeliveryCreationTransactionPort } from 'src/infrastructure/persistence/prisma/delivery/repositories/delivery-creation-transaction.port';
import { DELIVERY_EVENTS } from 'src/realtime/contracts/realtime-event.contract';
import { NodeGateway } from 'src/realtime/gatways/node.gateway';
import { UpdateDeliveryStopDestinationDto } from './dto/update-delivery-stop-destination.input';
import { PrismaDeliveryAssignmentRepository } from 'src/infrastructure/persistence/prisma/delivery/repositories/prisma-delivery-assignment.repository';

export class DeliveryStopWorkflow {
  constructor(
    private readonly transaction: DeliveryCreationTransactionPort,
    private readonly nodeGateway: NodeGateway,
    private readonly repo: PrismaDeliveryAssignmentRepository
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
  }) {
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

      // Si la parada ya está asignada a un cadete, no avisamos a todo el nodo.
      // (Acá más adelante se puede notificar a base / cadete asignado).
      if (context.isStopAssigned) {
        return;
      }

      if (!context.nodeId) {
        console.warn(
          `[WS] Comando ${commandId} sin nodeId; no se emite al nodo`,
        );
        return;
      }

      this.nodeGateway.emitToNode(
        context.nodeId,
        DELIVERY_EVENTS.DELIVERY_COMMAND_UPDATED,
        {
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
        },
      );
    } catch (error) {
      console.error(
        `[WS] Error al publicar actualización de stop ${dto.stopId} (commandId=${commandId}):`,
        error,
      );
    }
  }

  async accept(input: AcceptDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await service.accept(input);

      return { signal };
    });
  }

  async pickup(input: PickupDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await service.pickup(input);

      return { signal };
    });
  }

  async completed(input: DeliverDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await service.deliver(input);

      // Falta resolver el commandId real antes de actualizar
      // el estado logístico del DeliveryCommand.

      return { signal };
    });
  }

  async fail(input: FailDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await service.fail(input);

      return { signal };
    });
  }

  async cancel(input: CancelDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await service.cancel(input);

      return { signal };
    });
  }
}
