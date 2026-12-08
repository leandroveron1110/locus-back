export const DELIVERY_EVENTS = {
  DELIVERY_COMMAND_CREATED: "delivery.command.created",
  DELIVERY_COMMAND_UPDATED: "delivery.command.updated",
  DELIVERY_COMMAND_ASSIGNED: "delivery.command.assigned",
} as const;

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

export type BusinessEventType =
  (typeof BUSINESS_EVENTS)[keyof typeof BUSINESS_EVENTS];

export type DeliveryEventType =
  (typeof DELIVERY_EVENTS)[keyof typeof DELIVERY_EVENTS];

export type RealtimeEventType =
  | DeliveryEventType
  | BusinessEventType;

/**
 * Sobre genérico para representar un evento.
 *
 * No define ni limita la estructura de payload.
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

/**
 * Puerto de publicación hacia los nodos.
 *
 * El transporte recibe el nombre del evento y un payload opaco.
 * No conoce los modelos ni las reglas del dominio.
 */
export interface NodeRealtimePublisher {
  emitToNode<TPayload>(
    nodeId: string,
    eventName: DeliveryEventType,
    payload: TPayload,
  ): boolean;
}