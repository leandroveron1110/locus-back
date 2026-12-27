import {
  CreateDeliveryCommandInput,
  CreateDeliveryCommandService,
  DeliveryCommandRepositoryPort,
  UpdateLogisticsStatusService,
} from 'src/cores/delivery-command-core/public';

import {
  CreateDeliveryStopItemInput,
  CreateDeliveryStopsService,
} from 'src/cores/delivery-stop-core/public';

import { DeliveryCreationTransactionPort } from 'src/infrastructure/persistence/prisma/delivery/repositories/delivery-creation-transaction.port';

import { NodeGateway } from 'src/realtime/gatways/node.gateway';
import { LogisticsOriginGateway } from 'src/realtime/gatways/logistics-origin.gateway';

import { DELIVERY_EVENTS, LOGISTICS_ORIGIN_EVENTS } from 'src/realtime/contracts/realtime-event.contract';

import { ListActiveCommandsQuery } from 'src/delivery-command/services/query/list-active-commands/list-active-commands.query';

// =====================================================
// INPUT
// =====================================================

export interface CreateDeliveryCommandWorkflowInput {
  readonly command: CreateDeliveryCommandInput;
  readonly stops: readonly CreateDeliveryStopItemInput[];
}

// =====================================================
// WORKFLOW
// =====================================================

export class DeliveryCommandWorkflow {
  constructor(
    private readonly transaction: DeliveryCreationTransactionPort,
    private readonly nodeGateway: NodeGateway,
    private readonly logisticsOriginGateway: LogisticsOriginGateway,
    private readonly queryCommand: ListActiveCommandsQuery,
  ) {}

  // =====================================================
  // CREATE BY LOGISTICS
  // =====================================================

  async createByLogistic(input: CreateDeliveryCommandWorkflowInput) {
    const result = await this.transaction.execute(async (repositories) => {
      const createCommandService = new CreateDeliveryCommandService(
        repositories.commandRepository,
      );

      const createStopsService = new CreateDeliveryStopsService(
        repositories.stopRepository,
      );

      const command = await createCommandService.create(input.command);

      const stops = await createStopsService.create({
        commandId: command.commandId,
        deliveryCompanyId: command.deliveryCompanyId,
        stops: input.stops,
      });

      return { command, stops };
    });

    // Disparamos la notificación sin bloquear la respuesta.
    void this.publishDeliveryCreated({
      commandId: result.command.commandId,
      deliveryCompanyId: result.command.deliveryCompanyId,
      nodeId: input.command.nodeId,
      logisticsOriginId: input.command.logisticsOriginId,
    });

    if(result.command.logisticsOriginId) {
      const command = result.command;
      const stops = result.stops;
      void this.logisticsOriginGateway.emitToLogisticsOrigin(
        result.command.logisticsOriginId,
        LOGISTICS_ORIGIN_EVENTS.LOGISTICS_ORIGIN_CREATE_COMMAND,
        {
          command,
          stops
        }
      )
    }


    return result;
  }

  // =====================================================
  // CREATE BY BUSINESS
  // =====================================================

  async createByBusiness(input: CreateDeliveryCommandWorkflowInput) {
    const result = await this.transaction.execute(async (repositories) => {
      const createCommandService = new CreateDeliveryCommandService(
        repositories.commandRepository,
      );

      const createStopsService = new CreateDeliveryStopsService(
        repositories.stopRepository,
      );

      const command = await createCommandService.create(input.command);

      const stops = await createStopsService.create({
        commandId: command.commandId,
        deliveryCompanyId: command.deliveryCompanyId,
        stops: input.stops,
      });

      return { command, stops };
    });

    void this.publishDeliveryCreated({
      commandId: result.command.commandId,
      deliveryCompanyId: result.command.deliveryCompanyId,
      nodeId: input.command.nodeId,
      logisticsOriginId: input.command.logisticsOriginId,
    });
     if(result.command.logisticsOriginId) {
      const command = result.command;
      const stops = result.stops;
      void this.logisticsOriginGateway.emitToLogisticsOrigin(
        result.command.logisticsOriginId,
        LOGISTICS_ORIGIN_EVENTS.LOGISTICS_ORIGIN_CREATE_COMMAND,
        {
          command,
          stops
        }
      )
    }
    return result;
  }

  async cancelForBusiness(orderId: string) {
    const result = await this.transaction.execute(async (repo) => {
      const commandCore = new CreateDeliveryCommandService(repo.commandRepository);
      return commandCore.cancelForBusiness(orderId)
    })

    return result;
  } 

  // =====================================================
  // ACCEPT
  // =====================================================

  async accept(input: { command: string; nodeId: string }) {
    const result = await this.transaction.execute(async (repositories) => {
      const updateCommandService = new UpdateLogisticsStatusService(
        repositories.commandRepository,
      );

      const command = await updateCommandService.accept({
        commandId: input.command,
      });

      return { command };
    });

    if (result.command.data) {
      this.publishDeliveryUpdated({
        commandId: result.command.data.commandId,
        nodeId: input.nodeId,
        status: result.command.data.newStatus,
        logisticsOriginId: result.command.data.logisticsOriginId
      });
    }

    return result;
  }

  // =====================================================
  // PUBLISH DELIVERY CREATED
  // =====================================================

  private async publishDeliveryCreated(command: {
    commandId: string;
    deliveryCompanyId: string;
    nodeId?: string | null;
    logisticsOriginId?: string | null;
  }): Promise<void> {
    const { commandId, deliveryCompanyId, nodeId, logisticsOriginId } = command;

    // No hay destinatarios identificados.
    if (!nodeId && !logisticsOriginId) {
      return;
    }

    // Consultamos la información completa una sola vez.
    const commandQuery = await this.queryCommand.getCommandListItemsById({
      commandId,
      deliveryCompanyId,
    });

    // ---------------------------------------------------
    // NODE
    // ---------------------------------------------------

    if (nodeId) {
      this.nodeGateway.emitToNode(
        nodeId,
        DELIVERY_EVENTS.DELIVERY_COMMAND_CREATED,
        commandQuery,
      );

      console.log(`Solicitud ${commandId} notificada al nodo ${nodeId}`);
    }

    // ---------------------------------------------------
    // LOGISTICS ORIGIN
    // ---------------------------------------------------

    if (logisticsOriginId) {
      this.logisticsOriginGateway.emitToLogisticsOrigin(
        logisticsOriginId,
        DELIVERY_EVENTS.DELIVERY_COMMAND_CREATED,
        commandQuery,
      );

      console.log(
        `Solicitud ${commandId} notificada al origen logístico ${logisticsOriginId}`,
      );
    }
  }

  // =====================================================
  // PUBLISH DELIVERY UPDATED
  // =====================================================

  private publishDeliveryUpdated(command: {
    commandId: string;
    deliveryCompanyId?: string;
    nodeId?: string | null;
    logisticsOriginId?: string | null;
    status?: string;
  }): void {
    const payload = {
      commandId: command.commandId,
      deliveryCompanyId: command.deliveryCompanyId,
      nodeId: command.nodeId,
      logisticsOriginId: command.logisticsOriginId,
      status: command.status,
    };

    if (command.nodeId) {
      this.nodeGateway.emitToNode(
        command.nodeId,
        DELIVERY_EVENTS.DELIVERY_COMMAND_UPDATED,
        payload,
      );
    }

    if (command.logisticsOriginId) {
      this.logisticsOriginGateway.emitToLogisticsOrigin(
        command.logisticsOriginId,
        DELIVERY_EVENTS.DELIVERY_COMMAND_UPDATED,
        payload,
      );
    }
  }
}
