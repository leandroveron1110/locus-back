import {
  CommandSource,
  LogisticsCommandStatus,
} from '../domain/enums/delivery-command.enums';

export class DeliveryCommandCreatedSignal {
  constructor(
    public readonly commandId: string,
    public readonly source: CommandSource,
    public readonly deliveryCompanyId: string,
    public readonly logisticsStatus: LogisticsCommandStatus,
  ) {
    Object.freeze(this);
  }
}

export type DeliveryCommandResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      reason: DeliveryCommandFailure;
    };

export type DeliveryCommandFailure =
  | 'COMMAND_NOT_FOUND'
  | 'COMMAND_ALREADY_COMPLETED'
  | 'COMMAND_CONCURRENT_MODIFICATION'
  | 'COMMAND_STOPS_NOT_FINISHED'
  | 'COMMAND_ALREADY_CANCELLED'
  | 'COMMAND_STATUS_UNCHANGED'
  | 'COMMAND_ALREADY_FINALIZED'
  | 'BUSINESS_STATUS_UNCHANGED'
  | 'BUSINESS_COMMAND_ALREADY_FINALIZED';
