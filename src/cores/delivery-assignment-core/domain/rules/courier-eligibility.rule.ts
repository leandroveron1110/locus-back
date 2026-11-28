import { CourierEligibilityModel } from "../models/courier-eligibility.model";
import { AssignmentErrorCode } from "../enums/assignment-error-code.enum";

export type CourierEligibilityValidation =
  | {
      readonly valid: true;
    }
  | {
      readonly valid: false;
      readonly reason: AssignmentErrorCode;
    };

export class CourierEligibilityRule {
  static validate(
    courier: CourierEligibilityModel,
  ): CourierEligibilityValidation {
    if (courier.status !== "ACTIVE") {
      return {
        valid: false,
        reason: AssignmentErrorCode.COURIER_NOT_ACTIVE,
      };
    }

    if (!courier.isAvailable) {
      return {
        valid: false,
        reason: AssignmentErrorCode.COURIER_NOT_AVAILABLE,
      };
    }

    return { valid: true };
  }
}