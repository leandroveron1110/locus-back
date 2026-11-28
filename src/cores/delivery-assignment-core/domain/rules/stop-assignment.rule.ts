import { DeliveryStopAssignmentModel } from "../models/delivery-stop-assignment.model";
import { AssignmentErrorCode } from "../enums/assignment-error-code.enum";

export type StopAssignmentValidation =
  | {
      readonly valid: true;
    }
  | {
      readonly valid: false;
      readonly reason: AssignmentErrorCode;
    };

export class StopAssignmentRule {
  static validate(
    stop: DeliveryStopAssignmentModel,
  ): StopAssignmentValidation {
    if (stop.status !== "PENDING" && stop.status !== "ACCEPTED") {
      return {
        valid: false,
        reason: AssignmentErrorCode.STOP_NOT_PENDING,
      };
    }

    if (stop.activeCourierId !== null) {
      return {
        valid: false,
        reason: AssignmentErrorCode.STOP_ALREADY_ASSIGNED,
      };
    }

    return { valid: true };
  }
}