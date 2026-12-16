
/**
 * Eventos relacionados con pedidos y operaciones de logística.
 *
 * Se utilizan para notificar cambios a los clientes conectados
 * a los nodos y a los paneles involucrados.
 */
export const DELIVERY_EVENTS = {
  DELIVERY_COMMAND_CREATED: "delivery.command.created",
  DELIVERY_COMMAND_UPDATED: "delivery.command.updated",
  DELIVERY_COMMAND_ASSIGNED: "delivery.command.assigned",
} as const;

/**
 * Eventos disponibles para LogisticsOrigin.
 *
 * Permiten recibir actualizaciones y solicitar operaciones
 * relacionadas con los pedidos de su origen logístico.
 */
export const LOGISTICS_ORIGIN_EVENTS = {
  LOGISTICS_ORIGIN_UPDATED: "logistics-origin.updated",

  LOGISTICS_ORIGIN_CREATE_COMMAND: "logistics-origin.create.command",
  LOGISTICS_ORIGIN_CANCEL_COMMAND: "logistics-origin.cancel.command",
  LOGISTICS_ORIGIN_REASSIGN_COMMAND: "logistics-origin.reassign.command",

  STOP_STATUS_UPDATED: "logistics-origin.stop.status.updated",
  STOP_STATUS_UPDATED_ASSING: "logistics-origin.stop.status.updated.assing",
  STOP_DESTINATION_UPDATED: "logistics-origin.stop.destination.updated",
} as const;

/**
 * Eventos disponibles para Business.
 */
export const BUSINESS_EVENTS = {
  BUSINESS_UPDATED: "business.updated",

  BUSINESS_CREATE_COMMAND: "business.create.command",
  BUSINESS_CANCEL_COMMAND: "business.cancel.command",
  BUSINESS_FINISHED_COMMAND: "business.finished.command",
  BUSINESS_QUOTE_COMMAND: "business.quote.command",
  BUSINESS_ACCEPT_COMMAND: "business.accept.command",
  BUSINESS_ASSIGN_COMMAND: "business.assign.command",
  BUSINESS_IN_TRANSIT_COMMAND: "business.in.transit.command",
  BUSINESS_COMPLETE_COMMAND: "business.complete.command",
} as const;

// --------------------------------------------------
// Event types
// --------------------------------------------------

export type BusinessEventType =
  (typeof BUSINESS_EVENTS)[keyof typeof BUSINESS_EVENTS];

export type DeliveryEventType =
  (typeof DELIVERY_EVENTS)[keyof typeof DELIVERY_EVENTS];

export type LogisticsOriginEventType =
  (typeof LOGISTICS_ORIGIN_EVENTS)[keyof typeof LOGISTICS_ORIGIN_EVENTS];

export type RealtimeEventType =
  | DeliveryEventType
  | BusinessEventType
  | LogisticsOriginEventType;

// --------------------------------------------------
// Generic event
// --------------------------------------------------

/**
 * Sobre genérico para representar un evento.
 *
 * No define ni limita la estructura del payload.
 * Cada servicio que publica el evento decide qué información enviar.
 */
export interface RealtimeEvent<
  TPayload = unknown,
  TEventType extends string = string,
> {
  eventId: string;
  eventType: TEventType;
  occurredAt: string;
  payload: TPayload;
}

// --------------------------------------------------
// Publishers
// --------------------------------------------------

/**
 * Puerto de publicación hacia los nodos.
 */
export interface NodeRealtimePublisher {
  emitToNode<TPayload>(
    nodeId: string,
    eventName: DeliveryEventType,
    payload: TPayload,
  ): boolean;
}

/**
 * Puerto de publicación hacia LogisticsOrigin.
 */
export interface LogisticsOriginRealtimePublisher {
  emitToLogisticsOrigin<TPayload>(
    logisticsOriginId: string,
    eventName: DeliveryEventType | LogisticsOriginEventType,
    payload: TPayload,
  ): boolean;
}
