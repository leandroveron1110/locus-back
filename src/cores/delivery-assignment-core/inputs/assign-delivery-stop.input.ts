
export type AssignmentActorType =
  | "SYSTEM"
  | "DISPATCHER"
  | "COURIER"
  | "BUSINESS";

export interface AssignDeliveryStopInput {
  readonly stopId: string;
  readonly courierId: string;

  /**
   * Empresa logística desde cuyo contexto autenticado
   * se realiza la operación.
   *
   * Debe ser proporcionada por la frontera de aplicación,
   * nunca confiada directamente al frontend.
   */
  readonly deliveryCompanyId: string;

  /**
   * Información de auditoría.
   */
  readonly assignedByType: AssignmentActorType;
  readonly assignedById: string | null;
}
