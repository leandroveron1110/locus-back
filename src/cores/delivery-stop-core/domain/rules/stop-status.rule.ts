import { DeliveryStopResult } from '../../signals/delivery-stop-resul.signal';
import { DeliveryStopStatus } from '../enums/delivery-stop.enum';
import { ErrorCodes } from '../enums/error.enum';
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
  ): DeliveryStopResult<boolean> {
    if (current === next) {
      return {
        success: false,
        reason: ErrorCodes.STOP_STATUS_UNCHANGED,
      };
    }

    const allowed = ALLOWED_TRANSITIONS[current];

    if (!allowed?.includes(next)) {
      return {
        success: false,
        reason: ErrorCodes.INVALID_STOP_STATUS_TRANSITION,
      };
    }

    return {
      success: true,
      data: {
        signal: true,
      },
    };
  }

  static validateFailureReason(
    next: DeliveryStopStatus,
    failureReason?: string | null,
  ): DeliveryStopResult<string> {
    if (next !== DeliveryStopStatus.FAILED) {
      return {
        success: false,
        reason: ErrorCodes.INVALID_STOP_STATUS_TRANSITION,
      };
    }

    const normalized = failureReason?.trim();
    if (!normalized) {
      return {
        success: false,
        reason: ErrorCodes.FAILURE_REASON_REQUIRED,
      };
    }

    return {
      success: true,
      data: {
        signal: normalized,
      },
    };
  }
}
