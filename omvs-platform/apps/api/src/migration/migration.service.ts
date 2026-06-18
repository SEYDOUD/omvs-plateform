import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Subject, Observable } from 'rxjs';
import Redis from 'ioredis';

export interface MigrationEvent {
  step: string;
  status: 'start' | 'progress' | 'done' | 'error';
  message: string;
  count: number;
  total: number;
  percent: number;
  timestamp: string;
}

@Injectable()
export class MigrationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MigrationService.name);
  private sub: Redis;
  private pub: Redis;
  private eventSubject = new Subject<MigrationEvent>();

  constructor(private config: ConfigService) {}

  async onModuleInit() {
    const opts = {
      host: this.config.get('REDIS_HOST', 'redis'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get('REDIS_PASSWORD', ''),
    };
    this.pub = new Redis(opts);
    this.sub = new Redis(opts);

    await this.sub.subscribe('migration:progress');
    this.sub.on('message', (_channel, message) => {
      try {
        const event: MigrationEvent = JSON.parse(message);
        this.eventSubject.next(event);
      } catch {
        // ignore malformed messages
      }
    });

    // Réinitialise un statut 'error' résiduel laissé par un crash précédent
    const staleStatus = await this.pub.get('migration:status');
    if (staleStatus === 'error') {
      await this.pub.set('migration:status', 'idle');
      this.logger.warn('Statut migration résiduel "error" réinitialisé à "idle"');
    }

    this.logger.log('MigrationService connecté à Redis');
  }

  async onModuleDestroy() {
    this.sub?.disconnect();
    this.pub?.disconnect();
  }

  async startMigration(): Promise<{ ok: boolean; message: string }> {
    const status = await this.pub.get('migration:status');
    if (status === 'running') {
      return { ok: false, message: 'Migration déjà en cours' };
    }
    await this.pub.publish('migration:cmd', JSON.stringify({ action: 'start' }));
    this.logger.log('Commande start envoyée au container migration');
    return { ok: true, message: 'Migration démarrée' };
  }

  async getStatus(): Promise<string> {
    const status = await this.pub.get('migration:status');
    return status || 'idle';
  }

  async getReport(): Promise<object | null> {
    const raw = await this.pub.get('migration:last_report');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }

  async stopMigration(): Promise<{ ok: boolean }> {
    await this.pub.publish('migration:cmd', JSON.stringify({ action: 'stop' }));
    return { ok: true };
  }

  async resetStatus(): Promise<void> {
    await this.pub.publish('migration:cmd', JSON.stringify({ action: 'reset' }));
    await this.pub.set('migration:status', 'idle');
    await this.pub.del('migration:stop');
  }

  getEventStream(): Observable<MigrationEvent> {
    return this.eventSubject.asObservable();
  }

  // ── Dumps SQL .gz uploadés ────────────────────────────────────────────
  // Stockés sur disque par le contrôleur (volume partagé avec le conteneur
  // migration), les chemins sont juste référencés ici via Redis pour que
  // extract_wordpress.py les retrouve au moment de lancer le pipeline.

  async setCollectionsDumpPath(path: string | null): Promise<void> {
    if (path) await this.pub.set('migration:dump_collections_path', path);
    else await this.pub.del('migration:dump_collections_path');
  }

  async addCdaDumpPaths(paths: string[]): Promise<void> {
    if (!paths.length) return;
    const existing = await this.pub.get('migration:dump_cda_paths');
    const current = existing ? existing.split(',').filter(Boolean) : [];
    const merged = Array.from(new Set([...current, ...paths]));
    await this.pub.set('migration:dump_cda_paths', merged.join(','));
  }

  async getDumpPaths(): Promise<{ collectionsPath: string | null; cdaPaths: string[] }> {
    const collectionsPath = await this.pub.get('migration:dump_collections_path');
    const cdaRaw = await this.pub.get('migration:dump_cda_paths');
    return {
      collectionsPath: collectionsPath || null,
      cdaPaths: cdaRaw ? cdaRaw.split(',').filter(Boolean) : [],
    };
  }

  async clearDumpPaths(): Promise<void> {
    await this.pub.del('migration:dump_collections_path');
    await this.pub.del('migration:dump_cda_paths');
  }
}
