import {
  BusinessCommandStatusV2,
  CommandSource,
  DeliveryStopStatus,
  DestinationStatus,
  LogisticsCommandStatusV2,
  Prisma,
} from '@prisma/client';


export interface DeliveryCommandOrigin {
  name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  nodeId: string | null;
  nodeName: string | null;
  nodeCode: string | null;
}

export interface DeliveryCommandDestination {
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: DestinationStatus;
}

export interface DeliveryCommandDelivery {
  status: DeliveryStopStatus;
  courierId: string | null;
  courierName: string | null;
  courierPhone: string | null;
}

export interface DeliveryCommandListItem {
  commandId: string;
  orderId: string | null,
  stopId: string | null;
  source: CommandSource;
  logisticsStatus: LogisticsCommandStatusV2;
  businessStatus: BusinessCommandStatusV2 | null;
  createdAt: Date;
  updatedAt: Date;
  commandNotes: string | null;
  commandFailureReason: string | null;
  origin: DeliveryCommandOrigin;
  destination: DeliveryCommandDestination | null;
  delivery: DeliveryCommandDelivery | null;
  distanceKm: number | null;
  quotedCost: number | null;
  paymentAmount: number | null;
  stopNotes: string | null;
  stopFailureReason: string | null;
}

export interface ListActiveCommandsResult {
  items: DeliveryCommandListItem[];
  pagination: {
    hasMore: boolean;
    nextCursor: string | null;
  };
  meta: {
    commandCount: number;
    stopCount: number;
  };
}


