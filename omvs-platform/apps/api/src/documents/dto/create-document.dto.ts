import { IsString, IsNotEmpty, IsOptional, IsArray, IsIn, IsDateString } from 'class-validator';

export class CreateDocumentDto {
  @IsString() @IsNotEmpty() resoludocId: string;
  @IsString() @IsNotEmpty() titre: string;
  @IsOptional() @IsString() resume?: string;
  @IsOptional() @IsDateString() dateEdition?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() collection?: string;
  @IsOptional() @IsString() source_collection?: string;
  @IsOptional() @IsString() langue?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) auteurs?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) mots_cles?: string[];
  @IsOptional() @IsIn(['public', 'interne', 'exclu']) acces_chatbot?: string;
}

export class UpdateDocumentDto {
  @IsOptional() @IsString() titre?: string;
  @IsOptional() @IsString() resume?: string;
  @IsOptional() @IsDateString() dateEdition?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() collection?: string;
  @IsOptional() @IsString() source_collection?: string;
  @IsOptional() @IsString() langue?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) auteurs?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) mots_cles?: string[];
  @IsOptional() @IsIn(['public', 'interne', 'exclu']) acces_chatbot?: string;
}
