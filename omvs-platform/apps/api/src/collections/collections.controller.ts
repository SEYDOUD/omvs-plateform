import {
  Controller, Get, Post, Patch, Delete,
  Param, Query, Body, Res, UseGuards, UseInterceptors,
  UploadedFile, HttpCode, HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { CollectionsService } from './collections.service';
import { CreateCollectionDto, UpdateCollectionDto } from './dto/collection.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../users/schemas/user.schema';

@Controller('collections')
export class CollectionsController {
  constructor(private readonly collectionsService: CollectionsService) {}

  // ── Endpoints publics ───────────────────────────────────────────────────────

  @Get()
  findAll(): Promise<any[]> {
    return this.collectionsService.findAll();
  }

  @Get(':slug/cover')
  cover(@Param('slug') slug: string, @Res() res: Response): Promise<void> {
    return this.collectionsService.streamCover(slug, res);
  }

  @Get(':slug')
  findOne(
    @Param('slug') slug: string,
    @Query('page')      page?: string,
    @Query('limit')     limit?: string,
    @Query('categorie') categorie?: string,
    @Query('tags')      tags?: string,
  ): Promise<any> {
    return this.collectionsService.findBySlug(
      slug,
      parseInt(page  || '1',  10),
      parseInt(limit || '200', 10),
      categorie,
      tags,
    );
  }

  // ── Admin ───────────────────────────────────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DOCUMENTALISTE)
  create(@Body() dto: CreateCollectionDto) {
    return this.collectionsService.createCollection(dto);
  }

  @Post(':slug/cover')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DOCUMENTALISTE)
  @UseInterceptors(FileInterceptor('cover'))
  uploadCover(@Param('slug') slug: string, @UploadedFile() file: any) {
    return this.collectionsService.uploadCover(slug, file);
  }

  @Patch(':slug')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DOCUMENTALISTE)
  update(@Param('slug') slug: string, @Body() dto: UpdateCollectionDto) {
    return this.collectionsService.updateCollection(slug, dto);
  }

  @Delete(':slug')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('slug') slug: string) {
    return this.collectionsService.removeCollection(slug);
  }
}
