import { Controller, Get, Query, Param } from '@nestjs/common';
import { IsOptional, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { SearchService } from './search.service';

class SearchQueryDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() langue?: string;
  @IsOptional() @IsString() collection?: string;
  @IsOptional() @IsString() dateFrom?: string;
  @IsOptional() @IsString() dateTo?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number = 10;
}

class FacetsQueryDto {
  @IsOptional() @IsString() type?: string;
  @IsOptional() @IsString() langue?: string;
  @IsOptional() @IsString() collection?: string;
}

// Endpoints publics — pas de JwtAuthGuard
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  search(@Query() query: SearchQueryDto) {
    return this.searchService.search(query);
  }

  @Get('suggest')
  suggest(@Query('q') q: string) {
    return this.searchService.suggest(q || '');
  }

  @Get('facets')
  facets(@Query() query: FacetsQueryDto) {
    return this.searchService.facets(query);
  }

  @Get('similar/:resoludocId')
  similar(@Param('resoludocId') resoludocId: string) {
    return this.searchService.moreLikeThis(resoludocId);
  }
}
