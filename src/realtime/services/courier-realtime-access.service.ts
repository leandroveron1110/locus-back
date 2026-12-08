import { Injectable } from '@nestjs/common';

import { CourierRealtimeAccessPort } from '../ports/courier-realtime-access.port';

@Injectable()
export class CourierRealtimeAccessService {
  constructor(private readonly courierAccessPort: CourierRealtimeAccessPort) {}

  async isEnabled(courierId: string): Promise<boolean> {
    const courier = await this.courierAccessPort.findById(courierId);

    if (!courier) {
      return false;
    }

    return courier.status === 'ACTIVE' && courier.isAvailable === true;
  }

  async canJoinNode(
    courierId: string,
    requestedNodeId: string,
  ): Promise<boolean> {
    if (!requestedNodeId?.trim()) {
      return false;
    }

    const courier = await this.courierAccessPort.findById(courierId);

    if (!courier) {
      return false;
    }

    if (courier.status !== 'ACTIVE' || courier.isAvailable !== true) {
      return false;
    }

    return courier.currentNodeId === requestedNodeId;
  }
}
