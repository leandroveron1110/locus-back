
import { UpdateDeliveryStopDestinationInput } from '../inputs/update-delivery-stop-destination.input';
import { DeliveryStopRepositoryPort } from '../ports/delivery-stop.repository.port';
import { DestinationRule } from '../domain/rules/destination.rule';
import { DeliveryStopError } from '../domain/errors/delivery-stop.error';
import { DeliveryStopDestinationUpdatedSignal } from '../signals/delivery-stop-destination-updated.signal';

export class UpdateDeliveryStopDestinationService {
  constructor(
    private readonly repository: DeliveryStopRepositoryPort,
  ) {}

  async update(
    input: UpdateDeliveryStopDestinationInput,
  ): Promise<DeliveryStopDestinationUpdatedSignal> {
    DestinationRule.validateUpdate(input);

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

    const updated = await this.repository.updateDestination({
      stopId: input.stopId,
      deliveryCompanyId: input.deliveryCompanyId,

      previousAddress: current.address,
      previousLatitude: current.latitude,
      previousLongitude: current.longitude,
      expectedDestinationStatus: current.destinationStatus,

      newAddress: input.address.trim(),
      newLatitude: input.latitude ?? null,
      newLongitude: input.longitude ?? null,
      distanceKm: input.distanceKm ?? null,
      quotedCost: input.quotedCost ?? null,
      paymentAmount: input.paymentAmount ?? null,
      notes: input.notes?.trim() || null,

      actorType: input.actorType,
      actorId: input.actorId ?? null,
      reason: input.reason?.trim() || null,
    });

    if (!updated) {
      throw new DeliveryStopError(
        'El destino fue modificado por otra operación. Volvé a consultar la entrega.',
        'DESTINATION_CONCURRENT_MODIFICATION',
      );
    }

    return new DeliveryStopDestinationUpdatedSignal(
      input.stopId,
      input.address.trim(),
    );
  }
}
