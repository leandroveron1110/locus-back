import {
  UpdateLogisticsStatusAcceptInput,
  UpdateLogisticsStatusCompletInput,
  UpdateLogisticsStatusInput,
} from '../inputs/update-logistics-status.input';
import { DeliveryCommandRepositoryPort } from '../ports/delivery-command.repository.port';
import {
  CommandStatusRule,
  CommandStatusRuleFailure,
} from '../domain/rules/command-status.rule';
import { DeliveryCommandError } from '../domain/errors/delivery-command.error';
import { DeliveryCommandStatusUpdatedSignal } from '../signals/delivery-command-status-updated.signal';
import { DeliveryCommandResult, LogisticsCommandStatus } from '../public';

export class UpdateLogisticsStatusService {
  constructor(private readonly repository: DeliveryCommandRepositoryPort) {}

  async update(
    input: UpdateLogisticsStatusInput,
  ): Promise<DeliveryCommandStatusUpdatedSignal> {
    const current = await this.repository.findStatusesById(input.commandId);

    if (!current) {
      throw new DeliveryCommandError(
        'La solicitud logística no existe.',
        'COMMAND_NOT_FOUND',
      );
    }

    CommandStatusRule.validateLogisticsTransition(
      current.logisticsStatus,
      input.status,
    );

    const updated = await this.repository.updateLogisticsStatus(
      input.commandId,
      current.logisticsStatus,
      input.status,
      input.failureReason?.trim() || null,
    );

    if (!updated) {
      throw new DeliveryCommandError(
        'La solicitud fue modificada por otra operación. Volvé a consultar su estado.',
        'COMMAND_CONCURRENT_MODIFICATION',
      );
    }

    return new DeliveryCommandStatusUpdatedSignal(
      input.commandId,
      'LOGISTICS',
      current.logisticsStatus,
      input.status,
      current.logisticsOriginId
    );
  }

  async accept(input: UpdateLogisticsStatusAcceptInput) {
    // 1. Verificar que exista la solicitud.
    const current = await this.repository.findStatusesById(input.commandId);

    if (!current) {
      return {
        success: false,
        reason: 'COMMAND_NOT_FOUND',
      };
    }

    // 3. Validar la transición de estado.
    const validation = CommandStatusRule.validateLogisticsTransition(
      current.logisticsStatus,
      LogisticsCommandStatus.ACCEPTED,
    );

    if (!validation.success) {
      return {
        success: false,
        reason: validation.reason as CommandStatusRuleFailure,
      };
    }

    // 4. Actualizar el estado con control de concurrencia.
    await this.repository.updateLogisticsStatusAccept(
      input.commandId
    );


    // 5. Notificar que el cambio se realizó correctamente.
    return {
      success: true,
      data: new DeliveryCommandStatusUpdatedSignal(
        input.commandId,
        'LOGISTICS',
        current.logisticsStatus,
        LogisticsCommandStatus.ACCEPTED,
        current.logisticsOriginId
      ),
    };
  }

  async complete(
    input: UpdateLogisticsStatusCompletInput,
  ): Promise<DeliveryCommandResult<DeliveryCommandStatusUpdatedSignal>> {
    // 1. Verificar que exista la solicitud.
    const current = await this.repository.findStatusesById(input.commandId);

    if (!current) {
      return {
        success: false,
        reason: 'COMMAND_NOT_FOUND',
      };
    }

    // 2. Verificar que todos los destinos estén finalizados.
    const areAllStopsFinished =
      await this.repository.areAllDeliveryStopsFinished(input.commandId);

    if (!areAllStopsFinished) {
      return {
        success: false,
        reason: 'COMMAND_STOPS_NOT_FINISHED',
      };
    }

    // 3. Validar la transición de estado.
    const validation = CommandStatusRule.validateLogisticsTransition(
      current.logisticsStatus,
      LogisticsCommandStatus.COMPLETED,
    );

    if (!validation.success) {
      return {
        success: false,
        reason: validation.reason as CommandStatusRuleFailure,
      };
    }

    // 4. Actualizar el estado con control de concurrencia.
    const updated = await this.repository.updateLogisticsStatus(
      input.commandId,
      current.logisticsStatus,
      LogisticsCommandStatus.COMPLETED,
      null,
    );

    if (!updated) {
      return {
        success: false,
        reason: 'COMMAND_CONCURRENT_MODIFICATION',
      };
    }

    // 5. Notificar que el cambio se realizó correctamente.
    return {
      success: true,
      data: new DeliveryCommandStatusUpdatedSignal(
        input.commandId,
        'LOGISTICS',
        current.logisticsStatus,
        LogisticsCommandStatus.COMPLETED,
        current.logisticsOriginId
      ),
    };
  }
}
