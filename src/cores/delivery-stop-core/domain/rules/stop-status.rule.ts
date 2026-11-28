import { DeliveryStopStatus } from '../enums/delivery-stop.enum';
import { DeliveryStopError } from '../errors/delivery-stop.error';

/**
 * Matriz de transiciones permitidas para el ciclo de vida de un DeliveryStop.
 *
 * Estados:
 * - PENDING: creada, sin cadete asignado (o liberada para volver a tomar).
 * - ASSIGNED: asignada a un cadete, pendiente de que acepte.
 * - ACCEPTED: cadete aceptó la entrega, en camino al retiro o esperando retirar.
 * - PICKED_UP: cadete retiró el pedido en origen y está en camino al destino.
 * - DELIVERED: entrega completada con éxito (estado terminal).
 * - FAILED: no se pudo completar la entrega (estado terminal).
 * - CANCELLED: entrega cancelada antes de completarse (estado terminal).
 */
const ALLOWED_TRANSITIONS: Record<
  DeliveryStopStatus,
  readonly DeliveryStopStatus[]
> = {
  // Sin cadete: permite asignar a uno, marcar fallo o cancelar.
  [DeliveryStopStatus.PENDING]: [
    DeliveryStopStatus.ASSIGNED,
    DeliveryStopStatus.FAILED,
    DeliveryStopStatus.CANCELLED,
  ],

  // Asignada: permite aceptar, volver a PENDING (liberar/rechazar), fallar o cancelar.
  [DeliveryStopStatus.ASSIGNED]: [
    DeliveryStopStatus.ACCEPTED,
    DeliveryStopStatus.PENDING,
    DeliveryStopStatus.FAILED,
    DeliveryStopStatus.CANCELLED,
  ],

  // Aceptada: permite avanzar al retiro (PICKED_UP), fallar o cancelar.
  [DeliveryStopStatus.ACCEPTED]: [
    DeliveryStopStatus.PICKED_UP,
    DeliveryStopStatus.FAILED,
    DeliveryStopStatus.CANCELLED,
  ],

  // En retiro/camino: permite marcar como entregada o fallida.
  [DeliveryStopStatus.PICKED_UP]: [
    DeliveryStopStatus.DELIVERED,
    DeliveryStopStatus.FAILED,
  ],

  // Estados terminales: no permiten transiciones posteriores desde esta regla.
  [DeliveryStopStatus.DELIVERED]: [],
  [DeliveryStopStatus.FAILED]: [],
  [DeliveryStopStatus.CANCELLED]: [],
};
export class StopStatusRule {
  static validateTransition(
    current: DeliveryStopStatus,
    next: DeliveryStopStatus,
  ): void {
    if (current === next) {
      throw new DeliveryStopError(
        'La entrega ya tiene ese estado.',
        'STOP_STATUS_UNCHANGED',
      );
    }

    const allowed = ALLOWED_TRANSITIONS[current];

    if (!allowed?.includes(next)) {
      throw new DeliveryStopError(
        `No se permite cambiar una entrega de ${current} a ${next}.`,
        'INVALID_STOP_STATUS_TRANSITION',
      );
    }
  }

  static validateFailureReason(
    next: DeliveryStopStatus,
    failureReason?: string | null,
  ): string | null {
    if (next !== DeliveryStopStatus.FAILED) {
      return null;
    }

    const normalized = failureReason?.trim();
    if (!normalized) {
      throw new DeliveryStopError(
        'Para marcar una entrega como fallida es obligatorio indicar el motivo.',
        'FAILURE_REASON_REQUIRED',
      );
    }

    return normalized;
  }
}