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
