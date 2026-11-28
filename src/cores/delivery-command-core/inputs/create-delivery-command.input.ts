import { CommandSource, BusinessCommandStatus } from '../domain/enums/delivery-command.enums';

export interface CreateDeliveryCommandInput {
  readonly source: CommandSource;
  readonly deliveryCompanyId: string;

  readonly businessId?: string | null;
  readonly logisticsOriginId?: string | null;
  readonly orderId?: string | null;

  readonly businessStatus?: BusinessCommandStatus | null;

  readonly originName?: string | null;
  readonly originAddress?: string | null;
  readonly originLatitude?: number | null;
  readonly originLongitude?: number | null;

  readonly nodeId?: string | null;
  readonly notes?: string | null;
  readonly externalId?: string | null;
}