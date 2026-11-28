import {
  BusinessCommandStatus,
  LogisticsCommandStatus,
} from '../domain/enums/delivery-command.enums';

export class DeliveryCommandStatusUpdatedSignal {
  constructor(
    public readonly commandId: string,
    public readonly statusType: 'BUSINESS' | 'LOGISTICS',
    public readonly previousStatus: BusinessCommandStatus | LogisticsCommandStatus | null,
    public readonly newStatus: BusinessCommandStatus | LogisticsCommandStatus,
  ) {
    Object.freeze(this);
  }
}