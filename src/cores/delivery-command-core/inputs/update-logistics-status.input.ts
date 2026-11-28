import { LogisticsCommandStatus } from '../domain/enums/delivery-command.enums';

export interface UpdateLogisticsStatusInput {
  readonly commandId: string;
  readonly status: LogisticsCommandStatus;
  readonly failureReason?: string | null;
}


export interface UpdateLogisticsStatusCompletInput {
  readonly commandId: string;
  readonly failureReason?: string | null;
}

export interface UpdateLogisticsStatusAcceptInput {
  readonly commandId: string;
}