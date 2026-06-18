import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, Headers, Res, UseGuards, UseInterceptors,
  UploadedFile, HttpCode, HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { CollectionsService } from './collections.service';
import { CreateMediaItemDto } from './dto/collection.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../users/schemas/user.schema';

@Controller('media')
export class MediaController {
  constructor(private readonly collectionsService: CollectionsService) {}

  // ── Endpoints publics ────────────────────────────────────────────────────────

  @Get(':id/stream')
  stream(
    @Param('id') id: string,
    @Headers('range') range: string,
    @Res() res: Response,
  ): Promise<void> {
    return this.collectionsService.streamMedia(id, range, res);
  }

  @Get(':id/thumb')
  thumb(@Param('id') id: string, @Res() res: Response): Promise<void> {
    return this.collectionsService.streamThumb(id, res);
  }

  // ── Admin ────────────────────────────────────────────────────────────────────

  @Post('upload/:collectionSlug')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DOCUMENTALISTE)
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @Param('collectionSlug') slug: string,
    @UploadedFile() file: any,
    @Body() dto: CreateMediaItemDto,
  ) {
    return this.collectionsService.uploadMedia(slug, file, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DOCUMENTALISTE)
  update(@Param('id') id: string, @Body() dto: Partial<CreateMediaItemDto>) {
    return this.collectionsService.updateMediaItem(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.collectionsService.removeMediaItem(id);
  }

  @Post('reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.DOCUMENTALISTE)
  reorder(@Body('ids') ids: string[]) {
    return this.collectionsService.reorderItems(ids);
  }
}
