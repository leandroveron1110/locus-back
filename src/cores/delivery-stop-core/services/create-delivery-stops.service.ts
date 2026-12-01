
import { CreateDeliveryStopsInput } from '../inputs/create-delivery-stops.input';
import { DeliveryStopRepositoryPort } from '../ports/delivery-stop.repository.port';
import { CreateDeliveryStopsRule } from '../domain/rules/create-delivery-stops.rule';
import {
  DeliveryStopStatus,
  DestinationStatus,
} from '../domain/enums/delivery-stop.enum';
import { DeliveryStopsCreatedSignal } from '../signals/delivery-stops-created.signal';

export class CreateDeliveryStopsService {
  constructor(
    private readonly repository: DeliveryStopRepositoryPort,
  ) {}

  async create(
    input: CreateDeliveryStopsInput,
  ): Promise<DeliveryStopsCreatedSignal> {
    CreateDeliveryStopsRule.validate(input);

    const records = input.stops.map((stop) => ({
      commandId: input.commandId,
      deliveryCompanyId: input.deliveryCompanyId,

      destinationAddress: stop.destinationAddress?.trim() || null,
      destinationLatitude: stop.destinationLatitude ?? null,
      destinationLongitude: stop.destinationLongitude ?? null,

      quotedCost: stop.quotedCost,
      paymentAmount: stop.paymentAmount,
      distanceKm: stop.distanceKm,

      destinationStatus: DestinationStatus.PENDING,
      status: DeliveryStopStatus.PENDING,

      notes: stop.notes?.trim() || null,
    }));

    const created = await this.repository.createMany(records);

    return new DeliveryStopsCreatedSignal(
      input.commandId,
      created.map((stop) => stop.stopId),
    );
  }
}
