import {
  BusinessCommandStatus,
  CommandSource,
  LogisticsCommandStatus,
} from '../domain/enums/delivery-command.enums';

export interface CreateDeliveryCommandRecord {
  source: CommandSource;

  deliveryCompanyId: string;

  businessId: string | null;
  logisticsOriginId: string | null;
  orderId: string | null;

  businessStatus: BusinessCommandStatus | null;
  logisticsStatus: LogisticsCommandStatus;

  originName: string | null;
  originAddress: string;
  originLatitude: number;
  originLongitude: number;

  nodeId: string | null;
  notes: string | null;
  externalId: string | null;
}

export interface CreatedDeliveryCommand {
  readonly commandId: string;
  readonly logisticsOriginId: string | null;
  readonly deliveryCompanyId: string;
  readonly source: CommandSource;
  readonly logisticsStatus: LogisticsCommandStatus;
}

export interface CommandStatuses {
  readonly commandId: string;
  readonly businessStatus: BusinessCommandStatus | null;
  readonly logisticsStatus: LogisticsCommandStatus;
  readonly logisticsOriginId: string | null;
}

interface Stops {
  id: string;
  status: string;
}
export interface CommandByOrderId {
  id: string;
  orderId: string | null;
  stops: Stops[];
}

export interface DeliveryCommandRepositoryPort {
  create(record: CreateDeliveryCommandRecord): Promise<CreatedDeliveryCommand>;

  cancelForBusiness(commandIds: string[], stopIds: string[]): Promise<boolean>;

  findByOrderID(orderId: string): Promise<CommandByOrderId[]>;

  existsActiveCompany(deliveryCompanyId: string): Promise<boolean>;

  areAllDeliveryStopsFinished(commandId: string): Promise<boolean>;

  findStatusesById(commandId: string): Promise<CommandStatuses | null>;

  updateLogisticsStatus(
    commandId: string,
    expectedStatus: LogisticsCommandStatus,
    nextStatus: LogisticsCommandStatus,
    failureReason: string | null,
  ): Promise<boolean>;

  updateLogisticsStatusAccept(commandId: string): Promise<void>;

  updateBusinessStatus(
    commandId: string,
    expectedStatus: BusinessCommandStatus | null,
    nextStatus: BusinessCommandStatus,
  ): Promise<boolean>;
}
