import { IsString, IsOptional, IsArray, IsNumber, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCollectionDto {
  @IsString() nom: string;
  @IsString() slug: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() icone?: string;
  @IsOptional() @IsString() couleur?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsArray() categories?: { nom: string; slug: string; sous_categories: string[] }[];
  @IsOptional() @IsEnum(['public', 'interne', 'exclu']) acces_chatbot?: string;
  @IsOptional() @IsString() cover_key?: string;
  @IsOptional() @IsNumber() @Type(() => Number) ordre?: number;
}

export class UpdateCollectionDto {
  @IsOptional() @IsString() nom?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() icone?: string;
  @IsOptional() @IsString() couleur?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsArray() categories?: { nom: string; slug: string; sous_categories: string[] }[];
  @IsOptional() @IsEnum(['public', 'interne', 'exclu']) acces_chatbot?: string;
  @IsOptional() @IsString() cover_key?: string;
  @IsOptional() @IsNumber() @Type(() => Number) ordre?: number;
}

export class CreateMediaItemDto {
  @IsString() titre: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() categorie?: string;
  @IsOptional() @IsString() sous_categorie?: string;
  @IsOptional() @IsString() tags?: string;   // comma-separated, parsed in controller
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() date?: string;
  @IsOptional() @IsEnum(['public', 'interne', 'exclu']) acces_chatbot?: string;
}
