
import { DeliveryStopAssignmentModel } from "../domain/models/delivery-stop-assignment.model";
import { CourierEligibilityModel } from "../domain/models/courier-eligibility.model";
import { AssignmentActorType } from "../inputs/assign-delivery-stop.input";

export interface DeliveryAssignmentContext {
  readonly stop: DeliveryStopAssignmentModel | null;
  readonly courier: CourierEligibilityModel | null;
}

export interface CommitDeliveryStopAssignmentInput {
  readonly stopId: string;
  readonly courierId: string;
  readonly deliveryCompanyId: string;

  readonly assignedByType: AssignmentActorType;
  readonly assignedById: string | null;
}

export type CommitDeliveryStopAssignmentResult =
  | {
      readonly success: true;
    }
  | {
      readonly success: false;
      readonly reason:
        | "STOP_CHANGED"
        | "COURIER_CHANGED"
        | "COMPANY_MISMATCH";
    };

export interface DeliveryAssignmentRepositoryPort {
  /**
   * Obtiene la información necesaria para validar
   * la asignación.
   */
  getAssignmentContext(
    stopId: string,
    courierId: string,
  ): Promise<DeliveryAssignmentContext>;

  /**
   * Ejecuta la asignación de forma atómica.
   *
   * Debe:
   * 1. Comprobar nuevamente las condiciones críticas.
   * 2. Actualizar DeliveryStop.activeCourierId.
   * 3. Cambiar DeliveryStop.status a ASSIGNED.
   * 4. Crear StopAssignment.
   *
   * Todo dentro de una misma transacción.
   */
  commitAssignment(
    input: CommitDeliveryStopAssignmentInput,
  ): Promise<CommitDeliveryStopAssignmentResult>;

  commitReassignment(
    input: CommitDeliveryStopAssignmentInput,
  ): Promise<CommitDeliveryStopAssignmentResult> 
}
