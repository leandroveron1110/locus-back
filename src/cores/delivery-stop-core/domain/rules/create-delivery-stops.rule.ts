import { CreateDeliveryStopsInput } from '../../inputs/create-delivery-stops.input';
import { DeliveryStopError } from '../errors/delivery-stop.error';

export class CreateDeliveryStopsRule {
  static validate(input: CreateDeliveryStopsInput): void {
    if (!input.commandId?.trim()) {
      throw new DeliveryStopError(
        'El identificador de la solicitud es obligatorio.',
        'COMMAND_ID_REQUIRED',
      );
    }

    if (!Array.isArray(input.stops) || input.stops.length === 0) {
      throw new DeliveryStopError(
        'La solicitud debe contener al menos una entrega.',
        'STOPS_REQUIRED',
      );
    }

    for (const [index, stop] of input.stops.entries()) {
      this.validateCoordinates(
        stop.destinationLatitude,
        stop.destinationLongitude,
        `La entrega ${index + 1}`,
      );

      if (
        stop.destinationAddress !== undefined &&
        stop.destinationAddress !== null &&
        !stop.destinationAddress.trim()
      ) {
        throw new DeliveryStopError(
          `La dirección de la entrega ${index + 1} no puede estar vacía.`,
          'INVALID_DESTINATION_ADDRESS',
        );
      }
    }
  }

  private static validateCoordinates(
    latitude: number | null | undefined,
    longitude: number | null | undefined,
    label: string,
  ): void {
    const hasLatitude = latitude !== undefined && latitude !== null;
    const hasLongitude = longitude !== undefined && longitude !== null;

    if (hasLatitude !== hasLongitude) {
      throw new DeliveryStopError(
        `${label}: las coordenadas deben enviarse juntas.`,
        'INCOMPLETE_DESTINATION_COORDINATES',
      );
    }

    if (hasLatitude && hasLongitude) {
      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude! < -90 ||
        latitude! > 90 ||
        longitude! < -180 ||
        longitude! > 180
      ) {
        throw new DeliveryStopError(
          `${label}: las coordenadas no son válidas.`,
          'INVALID_DESTINATION_COORDINATES',
        );
      }
    }
  }
}