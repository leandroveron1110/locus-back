import { UpdateBusinessStatusInput } from '../inputs/update-business-status.input';
import { DeliveryCommandRepositoryPort } from '../ports/delivery-command.repository.port';
import { CommandStatusRule } from '../domain/rules/command-status.rule';
import { DeliveryCommandError } from '../domain/errors/delivery-command.error';
import { DeliveryCommandStatusUpdatedSignal } from '../signals/delivery-command-status-updated.signal';

export class UpdateBusinessStatusService {
  constructor(
    private readonly repository: DeliveryCommandRepositoryPort,
  ) {}

  async update(
    input: UpdateBusinessStatusInput,
  ): Promise<DeliveryCommandStatusUpdatedSignal> {
    const current = await this.repository.findStatusesById(input.commandId);

    if (!current) {
      throw new DeliveryCommandError(
        'La solicitud logística no existe.',
        'COMMAND_NOT_FOUND',
      );
    }

    CommandStatusRule.validateBusinessTransition(
      current.businessStatus,
      input.status,
    );

    const updated = await this.repository.updateBusinessStatus(
      input.commandId,
      current.businessStatus,
      input.status,
    );

    if (!updated) {
      throw new DeliveryCommandError(
        'La solicitud fue modificada por otra operación. Volvé a consultar su estado.',
        'COMMAND_CONCURRENT_MODIFICATION',
      );
    }

    return new DeliveryCommandStatusUpdatedSignal(
      input.commandId,
      'BUSINESS',
      current.businessStatus,
      input.status,
      current.logisticsOriginId
    );
  }
}