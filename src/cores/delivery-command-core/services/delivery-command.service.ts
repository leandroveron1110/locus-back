import { CreateDeliveryCommandInput } from '../inputs/create-delivery-command.input';
import { DeliveryCommandRepositoryPort } from '../ports/delivery-command.repository.port';
import { CreateDeliveryCommandRule } from '../domain/rules/create-delivery-command.rule';
import { LogisticsCommandStatus } from '../domain/enums/delivery-command.enums';
import { DeliveryCommandCreatedSignal, DeliveryCommandResult } from '../signals/delivery-command-created.signal';
import { ValidateCancelationForBusiness } from '../domain/rules/command-cancel-for-business.rule';

export class CreateDeliveryCommandService {
  constructor(private readonly repository: DeliveryCommandRepositoryPort) {}

  async create(
    input: CreateDeliveryCommandInput,
  ): Promise<DeliveryCommandCreatedSignal> {

    // 2. Verificar que la mensajería exista y esté activa.
    const companyExists = await this.repository.existsActiveCompany(
      input.deliveryCompanyId,
    );


    if (!companyExists) {
      throw new Error('La empresa de mensajería no existe o está inactiva.');
    }


    CreateDeliveryCommandRule.validate(input);

    const created = await this.repository.create({
      source: input.source,
      deliveryCompanyId: input.deliveryCompanyId,

      businessId: input.businessId ?? null,
      logisticsOriginId: input.logisticsOriginId ?? null,
      orderId: input.orderId ?? null,

      businessStatus: input.businessStatus ?? null,
      logisticsStatus: LogisticsCommandStatus.PENDING,

      originName: input.originName?.trim() || null,
      originAddress: input.originAddress?.trim(),
      originLatitude: input.originLatitude,
      originLongitude: input.originLongitude,
      
      nodeId: input.nodeId?.trim() || null,
      notes: input.notes?.trim() || null,
      externalId: input.externalId?.trim() || null,
    });

    return {
      commandId: created.commandId,
      source: created.source,
      logisticsOriginId: created.logisticsOriginId,
      deliveryCompanyId: created.deliveryCompanyId,
      logisticsStatus: created.logisticsStatus,
    };
  }


  async cancelForBusiness(orderId: string): Promise<DeliveryCommandResult<boolean>> {
    const command = await this.repository.findByOrderID(orderId);

    const plan = ValidateCancelationForBusiness(command);

    const isCancel = await this.repository.cancelForBusiness(plan.commandIds, plan.stopIds);

    if(isCancel) {
      return {
        success: true,
        data: true,
      }
    }

    return {
      success: false,
      reason:"COMMAND_STOPS_NOT_FINISHED"
    }
  }
}
