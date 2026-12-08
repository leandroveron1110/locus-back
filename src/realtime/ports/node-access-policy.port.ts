export abstract class NodeAccessPolicyPort {
  abstract canConnect(userId: string): Promise<boolean>;

  abstract canJoinNode(userId: string, nodeId: string): Promise<boolean>;
}