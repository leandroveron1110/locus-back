
export interface DeliveryCommandListResult {
  id: string;
  source: string;

  logisticsOriginId: string | null;
  businessId: string | null;

  logisticsStatus: string;
  businessStatus: string | null;

  createdAt: Date;
  updatedAt: Date;

  notes: string | null;
  failureReason: string | null;

  origin: {
    name: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    nodeId: string | null;
    nodeName: string | null;
    nodeCode: string | null;
  };

  stops: DeliveryStopListResult[];
}

export interface DeliveryStopListResult {
  id: string;

  destination: {
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    status: string;
  };

  status: string;

  courier: {
    id: string;
    fullName: string;
    phone: string | null;
    courierNumber: number | null;
  } | null;

  distanceKm: number | null;
  quotedCost: number | null;
  paymentAmount: number | null;

  notes: string | null;
  failureReason: string | null;
}
