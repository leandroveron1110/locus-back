import { DeliveryStopAssignmentModel } from "../models/delivery-stop-assignment.model";
import { AssignmentErrorCode } from "../enums/assignment-error-code.enum";

export type StopReassignmentValidation =
  | {
      readonly valid: true;
    }
  | {
      readonly valid: false;
      readonly reason: AssignmentErrorCode;
    };

export class StopReassignmentRule {
  static validate(
    stop: DeliveryStopAssignmentModel,
  ): StopReassignmentValidation {
    if (stop.status == "CANCELLED" || stop.status == "DELIVERED") {
      return {
        valid: false,
        reason: AssignmentErrorCode.STOP_NOT_PENDING,
      };
    }

    return { valid: true };
  }
}