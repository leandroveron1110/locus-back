import { IsNotEmpty, IsString } from "class-validator";

export class GetAvailableStopsDto {
  @IsString()
  @IsNotEmpty()
  companyId: string;

  @IsString()
  @IsNotEmpty()
  nodeId: string;
}