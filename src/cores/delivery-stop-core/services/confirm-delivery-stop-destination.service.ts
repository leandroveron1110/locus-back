
import { ConfirmDeliveryStopDestinationInput } from '../inputs/confirm-delivery-stop-destination.input';
import { DeliveryStopRepositoryPort } from '../ports/delivery-stop.repository.port';
import { DestinationRule } from '../domain/rules/destination.rule';
import { DeliveryStopError } from '../domain/errors/delivery-stop.error';
import { DestinationStatus } from '../domain/enums/delivery-stop.enum';

export class ConfirmDeliveryStopDestinationService {
  constructor(
    private readonly repository: DeliveryStopRepositoryPort,
  ) {}

  async confirm(
    input: ConfirmDeliveryStopDestinationInput,
  ): Promise<void> {
    const current = await this.repository.findDestinationById(
      input.stopId,
      input.deliveryCompanyId,
    );

    if (!current) {
      throw new DeliveryStopError(
        'La entrega no existe.',
        'STOP_NOT_FOUND',
      );
    }

    if (current.destinationStatus === DestinationStatus.CONFIRMED) {
      throw new DeliveryStopError(
        'El destino ya está confirmado.',
        'DESTINATION_ALREADY_CONFIRMED',
      );
    }

    DestinationRule.validateConfirmation(
      current.address,
      input.actorType,
    );

    const confirmed = await this.repository.confirmDestination(
      input.stopId,
      input.deliveryCompanyId,
      input.actorType,
      input.actorId ?? null,
      new Date(),
    );

    if (!confirmed) {
      throw new DeliveryStopError(
        'El destino fue modificado por otra operación o no pudo confirmarse.',
        'DESTINATION_CONFIRMATION_FAILED',
      );
    }
  }
}
