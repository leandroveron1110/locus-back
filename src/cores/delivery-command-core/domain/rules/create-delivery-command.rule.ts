import { CreateDeliveryCommandInput } from '../../inputs/create-delivery-command.input';
import { CommandSource } from '../enums/delivery-command.enums';
import { DeliveryCommandError } from '../errors/delivery-command.error';

export class CreateDeliveryCommandRule {
  static validate(input: CreateDeliveryCommandInput): void {
    if (!Object.values(CommandSource).includes(input.source)) {
      throw new DeliveryCommandError(
        'El origen de la solicitud no es válido.',
        'INVALID_COMMAND_SOURCE',
      );
    }

    const latitude = input.originLatitude;
    const longitude = input.originLongitude;

    const hasLatitude = latitude !== undefined && latitude !== null;
    const hasLongitude = longitude !== undefined && longitude !== null;

    if (hasLatitude !== hasLongitude) {
      throw new DeliveryCommandError(
        'Las coordenadas del origen deben enviarse juntas.',
        'INCOMPLETE_ORIGIN_COORDINATES',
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
        throw new DeliveryCommandError(
          'Las coordenadas del origen no son válidas.',
          'INVALID_ORIGIN_COORDINATES',
        );
      }
    }

    if (input.externalId !== undefined && input.externalId !== null) {
      if (!input.externalId.trim()) {
        throw new DeliveryCommandError(
          'El identificador externo no puede estar vacío.',
          'INVALID_EXTERNAL_ID',
        );
      }
    }
  }
}