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


export class DeliveryStopWorkflow {
  constructor(private readonly transaction: DeliveryCreationTransactionPort) {}

  // Dentro de tu clase Workflow existente:
  async accept(input: AcceptDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const updateStopStatusService = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await updateStopStatusService.accept({
        stopId: input.stopId,
        deliveryCompanyId: input.deliveryCompanyId,
      });

      // Acá mismo, dentro de la transacción, resolvés el resto si hace falta
      // (evento del stop, asignación/ruta, estado del command, etc.)

      return {
        signal,
      };
    });
  }

  async completed(input: DeliverDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const updateStopStatusService = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await updateStopStatusService.deliver({
        stopId: input.stopId,
        deliveryCompanyId: input.deliveryCompanyId,
        courierId: input.courierId
      });

      const updateLogistSatatus = new UpdateLogisticsStatusService(
        repositories.commandRepository
      )

      const isComplet = await updateLogistSatatus.complete({
        commandId: input.deliveryCompanyId
      });


      // Acá mismo, dentro de la transacción, resolvés el resto si hace falta
      // (evento del stop, asignación/ruta, estado del command, etc.)

      return {
        signal,
        isComplet
      };
    });
  }
}
