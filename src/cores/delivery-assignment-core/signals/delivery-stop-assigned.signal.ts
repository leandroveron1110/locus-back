export interface DeliveryStopAssignedSignal {
  readonly type: 'DELIVERY_STOP_ASSIGNED';

  readonly stopId: string;

  readonly courierId: string;
  readonly fullName: string;
  readonly courierNumber: number;
  readonly phone: string | null;

  readonly logisticsOriginId: string | null;
  readonly commandId: string;
  readonly deliveryCompanyId: string;
  readonly assignmentId: string;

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
