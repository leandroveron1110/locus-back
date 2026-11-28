
export interface LogisticsNodeResponseDto {
  id: string;
  name: string;
  code: string;
  description: string | null;
  polygon: unknown;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
