
export interface DeliveryStopAssignedSignal {
  readonly type: "DELIVERY_STOP_ASSIGNED";

  readonly assignmentId: string;
  readonly stopId: string;
  readonly courierId: string;
  readonly deliveryCompanyId: string;

  readonly assignedByType: string;
  readonly assignedById: string | null;

  readonly occurredAt: Date;
}


export type DeliveryAssignmentResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      reason: any;
    };