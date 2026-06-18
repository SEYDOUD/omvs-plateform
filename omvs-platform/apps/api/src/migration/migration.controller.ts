import {
  Controller, Post, Get, Delete,
  UseGuards, Sse, MessageEvent, Req,
  HttpCode, HttpStatus, UseInterceptors,
  UploadedFiles, BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync, statSync, unlinkSync } from 'fs';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { MigrationService } from './migration.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../users/schemas/user.schema';

// Dossier partagé avec le conteneur migration (./migration/data sur l'hôte).
// Vu d'ici (conteneur API)       : /app/migration-data
// Vu du conteneur migration      : /app/data  (même dossier hôte, montage différent)
const UPLOAD_DIR = process.env.MIGRATION_DATA_DIR || '/app/migration-data';
const MIGRATION_CONTAINER_DIR = process.env.MIGRATION_CONTAINER_DATA_DIR || '/app/data';

if (!existsSync(UPLOAD_DIR)) {
  mkdirSync(UPLOAD_DIR, { recursive: true });
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

const dumpUploadStorage = diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}_${sanitizeFilename(file.originalname)}`);
  },
});

function gzFileFilter(_req: any, file: any, cb: (error: Error | null, accept: boolean) => void) {
  if (extname(file.originalname).toLowerCase() !== '.gz') {
    return cb(new BadRequestException('Seuls les fichiers .gz sont acceptés'), false);
  }
  cb(null, true);
}

@Controller('admin/migration')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class MigrationController {
  constructor(private readonly migrationService: MigrationService) {}

  @Post('start')
  @HttpCode(HttpStatus.OK)
  async start() {
    return this.migrationService.startMigration();
  }

  // ── Upload des dumps SQL .gz ──────────────────────────────────────────
  @Post('upload-dump')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'collections', maxCount: 1 },
        { name: 'cda', maxCount: 6 },
      ],
      {
        storage: dumpUploadStorage,
        fileFilter: gzFileFilter,
        limits: { fileSize: 500 * 1024 * 1024 }, // 500 Mo / fichier
      },
    ),
  )
  async uploadDump(
    @UploadedFiles() files: { collections?: any[]; cda?: any[] },
  ) {
    const collectionsFile = files.collections?.[0];
    if (collectionsFile) {
      const containerPath = join(MIGRATION_CONTAINER_DIR, collectionsFile.filename);
      await this.migrationService.setCollectionsDumpPath(containerPath);
    }

    const cdaFiles = files.cda || [];
    if (cdaFiles.length) {
      const containerPaths = cdaFiles.map((f) => join(MIGRATION_CONTAINER_DIR, f.filename));
      await this.migrationService.addCdaDumpPaths(containerPaths);
    }

    if (!collectionsFile && !cdaFiles.length) {
      throw new BadRequestException('Aucun fichier reçu');
    }

    return {
      ok: true,
      collections: collectionsFile ? collectionsFile.originalname : null,
      cda: cdaFiles.map((f) => f.originalname),
    };
  }

  @Get('dumps')
  async getDumps() {
    const { collectionsPath, cdaPaths } = await this.migrationService.getDumpPaths();

    const describe = (containerPath: string) => {
      const localPath = join(UPLOAD_DIR, containerPath.split('/').pop() || '');
      let size = 0;
      let exists = false;
      try {
        const stat = statSync(localPath);
        size = stat.size;
        exists = true;
      } catch { /* fichier absent côté API (ne devrait pas arriver) */ }
      return { path: containerPath, filename: containerPath.split('/').pop(), size, exists };
    };

    return {
      collections: collectionsPath ? describe(collectionsPath) : null,
      cda: cdaPaths.map(describe),
    };
  }

  @Delete('dumps')
  @HttpCode(HttpStatus.OK)
  async clearDumps() {
    const { collectionsPath, cdaPaths } = await this.migrationService.getDumpPaths();

    const removeFile = (containerPath: string) => {
      const localPath = join(UPLOAD_DIR, containerPath.split('/').pop() || '');
      try { unlinkSync(localPath); } catch { /* déjà absent */ }
    };

    if (collectionsPath) removeFile(collectionsPath);
    cdaPaths.forEach(removeFile);

    await this.migrationService.clearDumpPaths();
    return { ok: true };
  }

  @Get('status')
  async status() {
    const status = await this.migrationService.getStatus();
    return { status };
  }

  @Get('report')
  async report() {
    const report = await this.migrationService.getReport();
    if (!report) return { error: 'Aucun rapport disponible' };
    return report;
  }

  @Post('stop')
  @HttpCode(HttpStatus.OK)
  async stop() {
    return this.migrationService.stopMigration();
  }

  @Delete('reset')
  @HttpCode(HttpStatus.OK)
  async reset() {
    await this.migrationService.resetStatus();
    return { ok: true };
  }

  // SSE — le token JWT est passé en query param car EventSource ne supporte pas les headers
  @Sse('stream')
  stream(@Req() req: any): Observable<MessageEvent> {
    return this.migrationService.getEventStream().pipe(
      map((event) => ({
        data: JSON.stringify(event),
        type: 'migration',
      })),
    );
  }
}
