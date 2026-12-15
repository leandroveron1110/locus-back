
export interface LogisticsOriginAccessPolicyPort {
  canConnect(userId: string): Promise<boolean>;

  canJoinLogisticsOrigin(
    userId: string,
    logisticsOriginId: string,
  ): Promise<boolean>;
}
