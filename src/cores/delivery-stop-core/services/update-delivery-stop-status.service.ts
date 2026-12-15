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
import { DeliveryStopResult } from '../signals/delivery-stop-resul.signal';
import { ErrorCodes } from '../domain/enums/error.enum';

export class UpdateDeliveryStopStatusService {
  constructor(private readonly repository: DeliveryStopRepositoryPort) {}

  async accept(
    input: AcceptDeliveryStopInput,
  ): Promise<DeliveryStopResult<DeliveryStopStatusUpdatedSignal>> {
    const current = await this.repository.findStatusById(
      input.stopId,
      input.deliveryCompanyId,
    );

    if (!current) {
      return {
        success: false,
        reason: ErrorCodes.STOP_NOT_FOUND,
      };
    }

    const transitionResult = StopStatusRule.validateTransition(
      current.status,
      DeliveryStopStatus.ACCEPTED,
    );

    if (!transitionResult.success) {
      return {
        success: false,
        reason: transitionResult.reason,
      };
    }

    const updated = await this.repository.accept(
      input.stopId,
      input.deliveryCompanyId,
    );

    if (!updated) {
      return {
        success: false,
        reason: ErrorCodes.STOP_CONCURRENT_MODIFICATION,
      };
    }

    return {
      success: true,
      data: {
        signal: new DeliveryStopStatusUpdatedSignal(
          input.stopId,
          current.logisticsOriginId,
          current.commandId,
          current.status,
          DeliveryStopStatus.ACCEPTED,
        ),
      },
    };
  }

  async pickup(
    input: PickupDeliveryStopInput,
  ): Promise<DeliveryStopResult<DeliveryStopStatusUpdatedSignal>> {
    const current = await this.repository.findStatusById(
      input.stopId,
      input.deliveryCompanyId,
    );

    if (!current) {
      return {
        success: false,
        reason: ErrorCodes.STOP_NOT_FOUND,
      };
    }

    const transitionResult = StopStatusRule.validateTransition(
      current.status,
      DeliveryStopStatus.PICKED_UP,
    );

    if (!transitionResult.success) {
      return {
        success: false,
        reason: transitionResult.reason,
      };
    }

    const updated = await this.repository.pickUp(
      input.stopId,
      input.deliveryCompanyId,
      new Date(),
    );

    if (!updated) {
      return {
        success: false,
        reason: ErrorCodes.STOP_CONCURRENT_MODIFICATION,
      };
    }

    return {
      success: true,
      data: {
        signal: new DeliveryStopStatusUpdatedSignal(
          input.stopId,
          current.logisticsOriginId,
          current.commandId,
          current.status,
          DeliveryStopStatus.PICKED_UP,
        ),
      },
    };
  }

  async deliver(
    input: DeliverDeliveryStopInput,
  ): Promise<DeliveryStopResult<DeliveryStopStatusUpdatedSignal>> {
    const current = await this.repository.findStatusById(
      input.stopId,
      input.deliveryCompanyId,
    );

    if (!current) {
      return {
        success: false,
        reason: ErrorCodes.STOP_NOT_FOUND,
      };
    }

    const transitionResult = StopStatusRule.validateTransition(
      current.status,
      DeliveryStopStatus.DELIVERED,
    );

    if (!transitionResult.success) {
      return {
        success: false,
        reason: transitionResult.reason,
      };
    }

    const updated = await this.repository.deliver(
      input.stopId,
      input.deliveryCompanyId,
      new Date(),
    );

    if (!updated) {
      return {
        success: false,
        reason: ErrorCodes.STOP_CONCURRENT_MODIFICATION,
      };
    }

    return {
      success: true,
      data: {
        signal: new DeliveryStopStatusUpdatedSignal(
          input.stopId,
          current.logisticsOriginId,
          current.commandId,
          current.status,
          DeliveryStopStatus.DELIVERED,
        ),
      },
    };
  }

  async fail(
    input: FailDeliveryStopInput,
  ): Promise<DeliveryStopResult<DeliveryStopStatusUpdatedSignal>> {
    const current = await this.repository.findStatusById(
      input.stopId,
      input.deliveryCompanyId,
    );

    if (!current) {
      return {
        success: false,
        reason: ErrorCodes.STOP_NOT_FOUND,
      };
    }

    const failureReason = StopStatusRule.validateFailureReason(
      DeliveryStopStatus.FAILED,
      input.failureReason,
    );

    if (!failureReason.success) {
      return {
        success: false,
        reason: failureReason.reason,
      };
    }

    const updated = await this.repository.fail(
      input.stopId,
      input.deliveryCompanyId,
      failureReason.data.signal,
    );

    if (!updated) {
      return {
        success: false,
        reason: ErrorCodes.STOP_CONCURRENT_MODIFICATION,
      };
    }

    return {
      success: true,
      data: {
        signal: new DeliveryStopStatusUpdatedSignal(
          input.stopId,
          current.logisticsOriginId,
          current.commandId,
          current.status,
          DeliveryStopStatus.FAILED,
        ),
      },
    };
  }

  async cancel(
    input: CancelDeliveryStopInput,
  ): Promise<DeliveryStopResult<DeliveryStopStatusUpdatedSignal>> {
    const current = await this.repository.findStatusById(
      input.stopId,
      input.deliveryCompanyId,
    );

    if (!current) {
      return {
        success: false,
        reason: ErrorCodes.STOP_NOT_FOUND,
      };
    }

    const transitionResult = StopStatusRule.validateTransition(
      current.status,
      DeliveryStopStatus.CANCELLED,
    );

    if (!transitionResult.success) {
      return {
        success: false,
        reason: transitionResult.reason,
      };
    }

    const updated = await this.repository.cancel(
      input.stopId,
      input.deliveryCompanyId,
      new Date(),
    );

    if (!updated) {
      return {
        success: false,
        reason: ErrorCodes.STOP_CONCURRENT_MODIFICATION,
      };
    }

    return {
      success: true,
      data: {
        signal: new DeliveryStopStatusUpdatedSignal(
          input.stopId,
          current.logisticsOriginId,
          current.commandId,
          current.status,
          DeliveryStopStatus.CANCELLED,
        ),
      },
    };
  }
}
