import { ActorType } from '../enums/delivery-stop.enum';
import { DeliveryStopError } from '../errors/delivery-stop.error';

export class DestinationRule {
  static validateUpdate(input: {
    address: string;
    latitude?: number | null;
    longitude?: number | null;
    actorType: ActorType;
  }): void {
    if (!input.address?.trim()) {
      throw new DeliveryStopError(
        'La dirección del destino es obligatoria.',
        'DESTINATION_ADDRESS_REQUIRED',
      );
    }

    const hasLatitude =
      input.latitude !== undefined && input.latitude !== null;

    const hasLongitude =
      input.longitude !== undefined && input.longitude !== null;

    if (hasLatitude !== hasLongitude) {
      throw new DeliveryStopError(
        'Las coordenadas deben enviarse juntas.',
        'INCOMPLETE_DESTINATION_COORDINATES',
      );
    }

    if (hasLatitude && hasLongitude) {
      if (
        !Number.isFinite(input.latitude) ||
        !Number.isFinite(input.longitude) ||
        input.latitude! < -90 ||
        input.latitude! > 90 ||
        input.longitude! < -180 ||
        input.longitude! > 180
      ) {
        throw new DeliveryStopError(
          'Las coordenadas del destino no son válidas.',
          'INVALID_DESTINATION_COORDINATES',
        );
      }
    }

    if (!Object.values(ActorType).includes(input.actorType)) {
      throw new DeliveryStopError(
        'El tipo de actor no es válido.',
        'INVALID_ACTOR_TYPE',
      );
    }
  }

  static validateConfirmation(
    address: string | null,
    actorType: ActorType,
  ): void {
    if (!address?.trim()) {
      throw new DeliveryStopError(
        'No se puede confirmar un destino sin dirección.',
        'DESTINATION_ADDRESS_REQUIRED',
      );
    }

    if (!Object.values(ActorType).includes(actorType)) {
      throw new DeliveryStopError(
        'El tipo de actor no es válido.',
        'INVALID_ACTOR_TYPE',
      );
    }
  }
}