import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { CollectionDoc, CollectionRecord } from './schemas/collection.schema';
import { MediaItemDoc, MediaItemRecord } from './schemas/media-item.schema';
import { CreateCollectionDto, UpdateCollectionDto, CreateMediaItemDto } from './dto/collection.dto';

@Injectable()
export class CollectionsService {
  private readonly logger = new Logger(CollectionsService.name);
  private readonly minioClient: Minio.Client;
  private readonly bucket: string;

  constructor(
    @InjectModel(CollectionDoc.name) private readonly collectionModel: Model<CollectionRecord>,
    @InjectModel(MediaItemDoc.name) private readonly mediaModel: Model<MediaItemRecord>,
    private readonly config: ConfigService,
  ) {
    const endpoint = config.get('MINIO_ENDPOINT', 'minio');
    const port     = config.get('MINIO_PORT', '9000');
    this.bucket    = config.get('MINIO_BUCKET', 'omvs-documents');
    this.minioClient = new Minio.Client({
      endPoint:  endpoint,
      port:      parseInt(port, 10),
      useSSL:    config.get('MINIO_USE_SSL', 'false') === 'true',
      accessKey: config.get('MINIO_USER', ''),
      secretKey: config.get('MINIO_PASSWORD', ''),
    });
  }

  // ── Collections ─────────────────────────────────────────────────────────────

  async findAll(): Promise<any[]> {
    const collections = await this.collectionModel.find().sort({ ordre: 1, nom: 1 }).lean();

    const counts = await this.mediaModel.aggregate([
      { $group: { _id: '$collection_slug', count: { $sum: 1 } } },
    ]);
    const countMap = counts.reduce((m: any, c: any) => {
      m[c._id] = c.count; return m;
    }, {} as Record<string, number>);

    return collections.map(c => ({
      ...c,
      item_count: countMap[c.slug] ?? 0,
      has_cover:  !!c.cover_key,
    }));
  }

  async findBySlug(
    slug: string,
    page = 1,
    limit = 24,
    categorie?: string,
    tags?: string,
  ): Promise<any> {
    const collection = await this.collectionModel.findOne({ slug }).lean();
    if (!collection) throw new NotFoundException(`Collection "${slug}" introuvable`);

    const filter: Record<string, any> = { collection_slug: slug };
    if (categorie) filter.categorie = categorie;
    if (tags)      filter.tags = { $in: tags.split(',').map(t => t.trim()) };

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.mediaModel.find(filter).sort({ ordre: 1, date: -1 }).skip(skip).limit(limit).lean(),
      this.mediaModel.countDocuments(filter),
    ]);

    return {
      collection: { ...collection, has_cover: !!collection.cover_key },
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  // ── Media streaming (proxy through API) ──────────────────────────────────────

  async streamMedia(id: string, range: string | undefined, res: any): Promise<void> {
    const item = await this.mediaModel.findById(id).lean();
    if (!item?.fichier?.minio_key) {
      res.status(404).json({ message: 'Fichier introuvable' });
      return;
    }
    const key         = item.fichier.minio_key;
    const contentType = item.fichier.mime_type || 'application/octet-stream';
    try {
      const stat = await this.minioClient.statObject(this.bucket, key);
      const size = stat.size;
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Type', contentType);
      if (range) {
        const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
        const start     = parseInt(startStr, 10);
        const end       = endStr ? parseInt(endStr, 10) : Math.min(start + 1024 * 1024 - 1, size - 1);
        const chunkSize = end - start + 1;
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
        res.setHeader('Content-Length', chunkSize);
        const stream = await this.minioClient.getPartialObject(this.bucket, key, start, chunkSize);
        stream.pipe(res);
      } else {
        res.setHeader('Content-Length', size);
        const stream = await this.minioClient.getObject(this.bucket, key);
        stream.pipe(res);
      }
    } catch (err: any) {
      this.logger.error(`streamMedia ${id}: ${err.message}`);
      if (!res.headersSent) res.status(500).json({ message: 'Erreur streaming' });
    }
  }

  async streamThumb(id: string, res: any): Promise<void> {
    const item = await this.mediaModel.findById(id).lean();
    const key  = item?.fichier?.thumbnail_key || item?.fichier?.minio_key;
    if (!key) { res.status(404).end(); return; }
    const contentType = item?.fichier?.mime_type?.startsWith('image/')
      ? item.fichier.mime_type : 'image/jpeg';
    try {
      const stream = await this.minioClient.getObject(this.bucket, key);
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      stream.pipe(res);
    } catch {
      res.status(404).end();
    }
  }

  async streamCover(slug: string, res: any): Promise<void> {
    const col = await this.collectionModel.findOne({ slug }).lean();
    if (!col?.cover_key) { res.status(404).end(); return; }
    try {
      const stream = await this.minioClient.getObject(this.bucket, col.cover_key);
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      stream.pipe(res);
    } catch {
      res.status(404).end();
    }
  }

  // ── Cover upload ──────────────────────────────────────────────────────────────

  async uploadCover(slug: string, file: any): Promise<{ cover_key: string }> {
    const col = await this.collectionModel.findOne({ slug }).lean();
    if (!col) throw new NotFoundException(`Collection "${slug}" introuvable`);
    const ext = file.originalname.split('.').pop() || 'jpg';
    const key = `collections/${slug}/cover_${Date.now()}.${ext}`;
    await this.minioClient.putObject(
      this.bucket, key,
      file.buffer, file.size,
      { 'Content-Type': file.mimetype },
    );
    await this.collectionModel.findOneAndUpdate({ slug }, { cover_key: key });
    return { cover_key: key };
  }

  // ── Media upload ─────────────────────────────────────────────────────────────

  async uploadMedia(
    collectionSlug: string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    dto: CreateMediaItemDto,
  ) {
    const collection = await this.collectionModel.findOne({ slug: collectionSlug }).lean();
    if (!collection) throw new NotFoundException('Collection introuvable');

    const ext = file.originalname.split('.').pop() || 'bin';
    const key = `collections/${collectionSlug}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

    await this.minioClient.putObject(
      this.bucket, key,
      file.buffer, file.size,
      { 'Content-Type': file.mimetype },
    );

    const tags = dto.tags
      ? dto.tags.split(',').map(t => t.trim()).filter(Boolean)
      : [];

    return this.mediaModel.create({
      collection_id:   collection._id,
      collection_slug: collectionSlug,
      titre:           dto.titre,
      description:     dto.description,
      categorie:       dto.categorie,
      sous_categorie:  dto.sous_categorie,
      tags,
      type:            dto.type || this.guessType(file.mimetype),
      date:            dto.date ? new Date(dto.date) : undefined,
      acces_chatbot:   dto.acces_chatbot || 'public',
      fichier: {
        minio_key: key,
        mime_type: file.mimetype,
        taille:    file.size,
      },
    });
  }

  private guessType(mime: string): string {
    if (mime.startsWith('image/')) return 'photo';
    if (mime.startsWith('video/')) return 'video';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime === 'application/pdf') return 'document';
    return 'document';
  }

  // ── CRUD collections ──────────────────────────────────────────────────────────

  async createCollection(dto: CreateCollectionDto) {
    return this.collectionModel.create(dto);
  }

  async updateCollection(slug: string, dto: UpdateCollectionDto) {
    const col = await this.collectionModel.findOneAndUpdate({ slug }, dto, { new: true });
    if (!col) throw new NotFoundException(`Collection "${slug}" introuvable`);
    return col;
  }

  async removeCollection(slug: string) {
    const col = await this.collectionModel.findOneAndDelete({ slug });
    if (!col) throw new NotFoundException(`Collection "${slug}" introuvable`);
    await this.mediaModel.deleteMany({ collection_slug: slug });
    return { deleted: true };
  }

  async updateMediaItem(id: string, dto: Partial<CreateMediaItemDto>) {
    const item = await this.mediaModel.findByIdAndUpdate(id, dto, { new: true });
    if (!item) throw new NotFoundException(`Item "${id}" introuvable`);
    return item;
  }

  async removeMediaItem(id: string) {
    const item = await this.mediaModel.findByIdAndDelete(id);
    if (!item) throw new NotFoundException(`Item "${id}" introuvable`);
    return { deleted: true };
  }

  async reorderItems(ids: string[]) {
    await Promise.all(
      ids.map((id, idx) => this.mediaModel.findByIdAndUpdate(id, { ordre: idx }))
    );
    return { reordered: ids.length };
  }
}
