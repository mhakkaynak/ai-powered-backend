import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import { IsString, Length } from "class-validator";

export class NotesDto {
  @ApiProperty({
    example:
      "Redis verileri bellekte tutar. TTL kayıt ömrünü belirler. Süre dolunca kayıt silinir.",
    minLength: 10,
    maxLength: 12000,
  })
  @Transform(({ value }) =>
    typeof value === "string"
      ? value.normalize().trim().replace(/\s+/g, " ")
      : value,
  )
  @IsString()
  @Length(10, 12000)
  notes!: string;
}
