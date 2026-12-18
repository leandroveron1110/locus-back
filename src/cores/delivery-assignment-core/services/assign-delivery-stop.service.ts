import { AssignDeliveryStopInput } from "../inputs/assign-delivery-stop.input";

import { DeliveryAssignmentRepositoryPort } from "../ports/delivery-assignment.repository.port";

import { StopAssignmentRule } from "../domain/rules/stop-assignment.rule";

import { CourierEligibilityRule } from "../domain/rules/courier-eligibility.rule";

import { AssignmentErrorCode } from "../domain/enums/assignment-error-code.enum";

import { DeliveryStopAssignedSignal } from "../signals/delivery-stop-assigned.signal";
import { StopReassignmentRule } from "../domain/rules/stop-reassignment.rule";

export type AssignDeliveryStopResult =
  | {
      readonly success: true;
      readonly data: {
        readonly signal: DeliveryStopAssignedSignal;
      };
    }
  | {
      readonly success: false;
      readonly reason: AssignmentErrorCode;
    };

export class AssignDeliveryStopService {
  constructor(
    private readonly repository: DeliveryAssignmentRepositoryPort,
  ) {}

  async assing(
    input: AssignDeliveryStopInput,
  ): Promise<AssignDeliveryStopResult> {
    // 1. Consultar la información necesaria.
    const context = await this.repository.getAssignmentContext(
      input.stopId,
      input.courierId,
    );

    // 2. Comprobar que la entrega exista.
    if (!context.stop) {
      return {
        success: false,
        reason: AssignmentErrorCode.STOP_NOT_FOUND,
      };
    }

    // 3. Comprobar que el cadete exista.
    if (!context.courier) {
      return {
        success: false,
        reason: AssignmentErrorCode.COURIER_NOT_FOUND,
      };
    }

    const { stop, courier } = context;

    // 4. Comprobar el ámbito de la operación.
    if (
      stop.deliveryCompanyId !== input.deliveryCompanyId ||
      courier.deliveryCompanyId !== input.deliveryCompanyId
    ) {
      return {
        success: false,
        reason: AssignmentErrorCode.COMPANY_MISMATCH,
      };
    }

    // 5. Validar que la entrega pueda asignarse.
    const stopValidation = StopAssignmentRule.validate(stop);

    if (!stopValidation.valid) {
      return {
        success: false,
        reason: stopValidation.reason,
      };
    }

    // 6. Validar que el cadete pueda recibir asignaciones.
    const courierValidation = CourierEligibilityRule.validate(courier);

    if (!courierValidation.valid) {
      return {
        success: false,
        reason: courierValidation.reason,
      };
    }

    // 7. Persistir la asignación atómicamente.
    const commit = await this.repository.commitAssignment({
      stopId: input.stopId,
      courierId: input.courierId,
      deliveryCompanyId: input.deliveryCompanyId,
      assignedByType: input.assignedByType,
      assignedById: input.assignedById,
    });

    // 8. Detectar modificaciones concurrentes.
    if (!commit.success) {
      console.log("comeit:error", commit)
      return {
        success: false,
        reason:
          commit.reason === "COMPANY_MISMATCH"
            ? AssignmentErrorCode.COMPANY_MISMATCH
            : AssignmentErrorCode.ASSIGNMENT_CONFLICT,
      };
    }

    // 9. Emitir el hecho consumado.
    const signal: DeliveryStopAssignedSignal = {
      type: "DELIVERY_STOP_ASSIGNED",
      stopId: input.stopId,
      courierId: input.courierId,
      deliveryCompanyId: input.deliveryCompanyId,
      logisticsOriginId: stop.logisticsOriginId,
      commandId: stop.commandId,
      courierNumber: courier.courierNumber,
      fullName: courier.fullName,
      phone: courier.phone,
    };

    return {
      success: true,
      data: { signal },
    };
  }

  async reassing(
    input: AssignDeliveryStopInput,
  ): Promise<AssignDeliveryStopResult> {
    // 1. Consultar la información necesaria.
    const context = await this.repository.getAssignmentContext(
      input.stopId,
      input.courierId,
    );

    // 2. Comprobar que la entrega exista.
    if (!context.stop) {
      return {
        success: false,
        reason: AssignmentErrorCode.STOP_NOT_FOUND,
      };
    }

    // 3. Comprobar que el cadete exista.
    if (!context.courier) {
      return {
        success: false,
        reason: AssignmentErrorCode.COURIER_NOT_FOUND,
      };
    }

    const { stop, courier } = context;

    // 4. Comprobar el ámbito de la operación.
    if (
      stop.deliveryCompanyId !== input.deliveryCompanyId ||
      courier.deliveryCompanyId !== input.deliveryCompanyId
    ) {
      return {
        success: false,
        reason: AssignmentErrorCode.COMPANY_MISMATCH,
      };
    }

    // 5. Validar que la entrega pueda asignarse.
    const stopValidation = StopReassignmentRule.validate(stop);

    if (!stopValidation.valid) {
      return {
        success: false,
        reason: stopValidation.reason,
      };
    }

    // 6. Validar que el cadete pueda recibir asignaciones.
    const courierValidation = CourierEligibilityRule.validate(courier);

    if (!courierValidation.valid) {
      return {
        success: false,
        reason: courierValidation.reason,
      };
    }

    // 7. Persistir la asignación atómicamente.
    const commit = await this.repository.commitReassignment({
      stopId: input.stopId,
      courierId: input.courierId,
      deliveryCompanyId: input.deliveryCompanyId,
      assignedByType: input.assignedByType,
      assignedById: input.assignedById,
    });

    // 8. Detectar modificaciones concurrentes.
    if (!commit.success) {
      console.log("comeit:error", commit)
      return {
        success: false,
        reason:
          commit.reason === "COMPANY_MISMATCH"
            ? AssignmentErrorCode.COMPANY_MISMATCH
            : AssignmentErrorCode.ASSIGNMENT_CONFLICT,
      };
    }

    // 9. Emitir el hecho consumado.
    const signal: DeliveryStopAssignedSignal = {
      type: "DELIVERY_STOP_ASSIGNED",
      stopId: input.stopId,
      courierId: input.courierId,
      deliveryCompanyId: input.deliveryCompanyId,
      logisticsOriginId: stop.logisticsOriginId,
      commandId: stop.commandId,
      courierNumber: courier.courierNumber,
      fullName: courier.fullName,
      phone: courier.phone,
    };

    return {
      success: true,
      data: { signal },
    };
  }
}