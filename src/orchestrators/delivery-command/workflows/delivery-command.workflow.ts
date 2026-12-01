import {
  CreateDeliveryCommandInput,
  CreateDeliveryCommandService,
  UpdateLogisticsStatusService,
} from 'src/cores/delivery-command-core/public';
import {
  AcceptDeliveryStopInput,
  CreateDeliveryStopItemInput,
  CreateDeliveryStopsService,
  DeliverDeliveryStopInput,
  UpdateDeliveryStopStatusInput,
  UpdateDeliveryStopStatusService,
} from 'src/cores/delivery-stop-core/public';
import { DeliveryCreationTransactionPort } from 'src/infrastructure/persistence/prisma/delivery/repositories/delivery-creation-transaction.port';

export interface CreateDeliveryCommandWorkflowInput {
  readonly command: CreateDeliveryCommandInput;
  readonly stops: readonly CreateDeliveryStopItemInput[];
}

export class DeliveryCommandWorkflow {
  constructor(private readonly transaction: DeliveryCreationTransactionPort) {}

  async createByLogistic(input: CreateDeliveryCommandWorkflowInput) {

    return this.transaction.execute(async (repositories) => {
      const transactionStart = performance.now();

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

      return {
        command,
        stops,
      };
    });
  }

  async createByBusiness(input: CreateDeliveryCommandWorkflowInput) {
    const totalStart = performance.now();

    return this.transaction.execute(async (repositories) => {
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
      });

      return {
        command,
        stops,
      };
    });
  }

  async accept(input: { command: string }) {
    return this.transaction.execute(async (repositories) => {
      const updateCommandService = new UpdateLogisticsStatusService(
        repositories.commandRepository,
      );

      const command = await updateCommandService.accept({
        commandId: input.command,
      });

      return {
        command,
      };
    });
  }
}
