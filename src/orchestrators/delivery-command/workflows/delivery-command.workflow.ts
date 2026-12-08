import { Optional } from '@nestjs/common';

import {
  CreateDeliveryCommandInput,
  CreateDeliveryCommandService,
  UpdateLogisticsStatusService,
} from 'src/cores/delivery-command-core/public';

import {
  CreateDeliveryStopItemInput,
  CreateDeliveryStopsService,
} from 'src/cores/delivery-stop-core/public';

import { DeliveryCreationTransactionPort } from 'src/infrastructure/persistence/prisma/delivery/repositories/delivery-creation-transaction.port';

import { NodeGateway } from 'src/realtime/gatways/node.gateway';
import { DELIVERY_EVENTS } from 'src/realtime/contracts/realtime-event.contract';
import { ListActiveCommandsQuery } from 'src/delivery-command/services/query/list-active-commands/list-active-commands.query';

export interface CreateDeliveryCommandWorkflowInput {
  readonly command: CreateDeliveryCommandInput;
  readonly stops: readonly CreateDeliveryStopItemInput[];
}

export class DeliveryCommandWorkflow {
  constructor(
    private readonly transaction: DeliveryCreationTransactionPort,
    private readonly nodeGateway: NodeGateway,
    private readonly queryCommand: ListActiveCommandsQuery,
  ) {}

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

    console.log(
      `Solicitud logística creada: ${result.command.commandId} con ${result.stops.stopIds.length} paradas`,
    );

    this.publishDeliveryCreated({
      commandId: result.command.commandId,
      deliveryCompanyId: result.command.deliveryCompanyId,
      nodeId: input.command.nodeId,
    });

    return result;
  }

  async createByBusiness(input: CreateDeliveryCommandWorkflowInput) {
    const totalStart = performance.now();

    const result = await this.transaction.execute(async (repositories) => {
      const transactionStart = performance.now();

      const createCommandService = new CreateDeliveryCommandService(
        repositories.commandRepository,
      );

      const createStopsService = new CreateDeliveryStopsService(
        repositories.stopRepository,
      );

      const commandStart = performance.now();

      const command = await createCommandService.create(input.command);

      const commandEnd = performance.now();

      const stopsStart = performance.now();

      const stops = await createStopsService.create({
        commandId: command.commandId,
        deliveryCompanyId: command.deliveryCompanyId,
        stops: input.stops,
      });

      const stopsEnd = performance.now();

      console.log({
        commandMs: commandEnd - commandStart,
        stopsMs: stopsEnd - stopsStart,
        transactionWorkMs: performance.now() - transactionStart,
        command: 1,
        stops: input.stops.length,
        totalMs: performance.now() - totalStart,
      });

      return { command, stops };
    });

    this.publishDeliveryCreated(result.command);

    return result;
  }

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
      });
    }

    return result;
  }

  private async publishDeliveryCreated(command: {
    commandId: string;
    deliveryCompanyId: string;
    nodeId?: string | null;
  }) {
    console.log(`NodeId: ${command.nodeId}`);
    if (!command.nodeId) {
      return;
    }

    const commandQuery = await this.queryCommand.getCommandListItemsById({
      commandId: command.commandId,
      deliveryCompanyId: command.deliveryCompanyId,
    });

    console.log("command-query", commandQuery)

    console.log(
      `Emitiendo evento de creación de solicitud logística a nodo ${command.nodeId}`,
    );
    this.nodeGateway.emitToNode(
      command.nodeId,
      DELIVERY_EVENTS.DELIVERY_COMMAND_CREATED,
      commandQuery,
    );
  }

  private publishDeliveryUpdated(command: {
    commandId: string;
    deliveryCompanyId?: string;
    nodeId?: string | null;
    status?: string;
  }): void {
    if (!this.nodeGateway || !command.nodeId) {
      return;
    }

    this.nodeGateway.emitToNode(
      command.nodeId,
      DELIVERY_EVENTS.DELIVERY_COMMAND_UPDATED,
      {
        commandId: command.commandId,
        deliveryCompanyId: command.deliveryCompanyId,
        nodeId: command.nodeId,
        status: command.status,
      },
    );
  }
}
