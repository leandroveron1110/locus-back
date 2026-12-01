import { CancelDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/cancel-delivery-stop.input';
import { FailDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/fail-delivery-stop.input';
import { PickupDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/pickup-delivery-stop.input';
import { RejectDeliveryStopInput } from 'src/cores/delivery-stop-core/inputs/stauts/reject-delivery-stop.input';
import {
  AcceptDeliveryStopInput,
  DeliverDeliveryStopInput,
  UpdateDeliveryStopDestinationInput,
  UpdateDeliveryStopDestinationService,
  UpdateDeliveryStopStatusService,
} from 'src/cores/delivery-stop-core/public';

import { DeliveryCreationTransactionPort } from 'src/infrastructure/persistence/prisma/delivery/repositories/delivery-creation-transaction.port';

export class DeliveryStopWorkflow {
  constructor(private readonly transaction: DeliveryCreationTransactionPort) {}

  async updateDeliveryStopDestination(
    input: UpdateDeliveryStopDestinationInput,
  ) {
    return this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopDestinationService(
        repositories.stopRepository,
      );

      const signal = await service.update(input);

      return { signal };
    });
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

  async reject(input: RejectDeliveryStopInput) {
    return this.transaction.execute(async (repositories) => {
      const service = new UpdateDeliveryStopStatusService(
        repositories.stopRepository,
      );

      const signal = await service.reject(input);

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
