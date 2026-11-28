import { DeliveryStopRepositoryPort } from '../ports/delivery-stop.repository.port';
import { StopStatusRule } from '../domain/rules/stop-status.rule';
import { DeliveryStopError } from '../domain/errors/delivery-stop.error';
import { DeliveryStopStatusUpdatedSignal } from '../signals/delivery-stop-status-updated.signal';
import { DeliveryStopStatus } from '../domain/enums/delivery-stop.enum';

import { AcceptDeliveryStopInput } from '../inputs/stauts/accept-delivery-stop.input';
import { RejectDeliveryStopInput } from '../inputs/stauts/reject-delivery-stop.input';
import { PickupDeliveryStopInput } from '../inputs/stauts/pickup-delivery-stop.input';
import { DeliverDeliveryStopInput } from '../inputs/stauts/deliver-delivery-stop.input';
import { FailDeliveryStopInput } from '../inputs/stauts/fail-delivery-stop.input';
import { CancelDeliveryStopInput } from '../inputs/stauts/cancel-delivery-stop.input';

export class UpdateDeliveryStopStatusService {
  constructor(private readonly repository: DeliveryStopRepositoryPort) {}

  async accept(
    input: AcceptDeliveryStopInput,
  ): Promise<DeliveryStopStatusUpdatedSignal> {
    return this.changeStatus(
      input.stopId,
      input.deliveryCompanyId,
      DeliveryStopStatus.ACCEPTED,
    );
  }
  

  async reject(
    input: RejectDeliveryStopInput,
  ): Promise<DeliveryStopStatusUpdatedSignal> {
    return this.changeStatus(
      input.stopId,
      input.deliveryCompanyId,
      DeliveryStopStatus.PENDING,
    );
  }

  async pickup(
    input: PickupDeliveryStopInput,
  ): Promise<DeliveryStopStatusUpdatedSignal> {
    return this.changeStatus(
      input.stopId,
      input.deliveryCompanyId,
      DeliveryStopStatus.PICKED_UP,
    );
  }

  async deliver(
    input: DeliverDeliveryStopInput,
  ): Promise<DeliveryStopStatusUpdatedSignal> {
    return this.changeStatus(
      input.stopId,
      input.deliveryCompanyId,
      DeliveryStopStatus.DELIVERED,
    );
  }

  async fail(
    input: FailDeliveryStopInput,
  ): Promise<DeliveryStopStatusUpdatedSignal> {
    const failureReason = StopStatusRule.validateFailureReason(
      DeliveryStopStatus.FAILED,
      input.failureReason,
    );

    return this.changeStatus(
      input.stopId,
      input.deliveryCompanyId,
      DeliveryStopStatus.FAILED,
      failureReason,
    );
  }

  async cancel(
    input: CancelDeliveryStopInput,
  ): Promise<DeliveryStopStatusUpdatedSignal> {
    return this.changeStatus(
      input.stopId,
      input.deliveryCompanyId,
      DeliveryStopStatus.CANCELLED,
    );
  }

  private async changeStatus(
    stopId: string,
    deliveryCompanyId: string,
    nextStatus: DeliveryStopStatus,
    failureReason: string | null = null,
  ): Promise<DeliveryStopStatusUpdatedSignal> {
    const current = await this.repository.findStatusById(
      stopId,
      deliveryCompanyId,
    );

    if (!current) {
      throw new DeliveryStopError('La entrega no existe.', 'STOP_NOT_FOUND');
    }

    StopStatusRule.validateTransition(current.status, nextStatus);

    const updated = await this.repository.updateStatus(
      stopId,
      deliveryCompanyId,
      current.status,
      nextStatus,
      failureReason,
      new Date(),
    );

    if (!updated) {
      throw new DeliveryStopError(
        'La entrega fue modificada por otra operación.',
        'STOP_CONCURRENT_MODIFICATION',
      );
    }

    return new DeliveryStopStatusUpdatedSignal(
      stopId,
      current.status,
      nextStatus,
    );
  }
}
