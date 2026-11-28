import { BusinessCommandStatus } from '../domain/enums/delivery-command.enums';

export interface UpdateBusinessStatusInput {
  readonly commandId: string;
  readonly status: BusinessCommandStatus;
}