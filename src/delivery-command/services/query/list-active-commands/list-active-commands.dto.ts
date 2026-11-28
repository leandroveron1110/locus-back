import { IsOptional, IsString, IsUUID } from 'class-validator';

export class ListActiveCommandsDto {
  @IsUUID()
  deliveryCompanyId: string;

  @IsOptional()
  @IsString()
  cursor?: string;
}