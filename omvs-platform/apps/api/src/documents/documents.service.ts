import {
  Injectable, NotFoundException, Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { DocumentDoc, DocumentRecord } from './schemas/document.schema';
import { QueryDocumentsDto } from './dto/query-documents.dto';
import { CreateDocumentDto, UpdateDocumentDto } from './dto/create-document.dto';
import { SearchService } from '../search/search.service';

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);
  private readonly minioClient: Minio.Client;
  private readonly bucket: string;

  constructor(
    @InjectModel(DocumentDoc.name) private readonly docModel: Model<DocumentRecord>,
    private readonly searchService: SearchService,
    private readonly config: ConfigService,
  ) {
    this.bucket = config.get('MINIO_BUCKET', 'omvs-documents');
    this.minioClient = new Minio.Client({
      endPoint: config.get('MINIO_ENDPOINT', 'minio'),
      port:     parseInt(config.get('MINIO_PORT', '9000'), 10),
      useSSL:   config.get('MINIO_USE_SSL', 'false') === 'true',
      accessKey: config.get('MINIO_USER', ''),
      secretKey: config.get('MINIO_PASSWORD', ''),
    });
  }

  async findAll(query: QueryDocumentsDto) {
    const { q, type, langue, collection, dateFrom, dateTo, page = 1, limit = 10 } = query;
    const filter: Record<string, any> = {};

    if (q) filter.titre = { $regex: q, $options: 'i' };
    if (type)       filter.type = type;
    if (langue)     filter.langue = langue;
    if (collection) filter.collection = collection;
    if (dateFrom || dateTo) {
      filter.dateEdition = {};
      if (dateFrom) filter.dateEdition.$gte = new Date(dateFrom);
      if (dateTo)   filter.dateEdition.$lte = new Date(dateTo);
    }

    const skip = (page - 1) * limit;
    const [docs, total] = await Promise.all([
      this.docModel.find(filter).sort({ dateEdition: -1 }).skip(skip).limit(limit).lean(),
      this.docModel.countDocuments(filter),
    ]);

    return { docs, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async findOne(id: string): Promise<DocumentRecord> {
    const filter = isValidObjectId(id)
      ? { $or: [{ _id: id }, { resoludocId: id }] }
      : { resoludocId: id };
    const doc = await this.docModel.findOne(filter as any);
    if (!doc) throw new NotFoundException(`Document ${id} introuvable`);
    return doc;
  }

  async getDownloadUrl(id: string): Promise<{ url: string; filename: string; expiresIn: number }> {
    const doc = await this.findOne(id);

    // Fallback : si pas de minio_key, utiliser l'URL WordPress d'origine
    if (!doc.fichier?.minio_key) {
      const wpUrl = doc.fichier?.url_wordpress;
      if (wpUrl) {
        const filename = wpUrl.split('/').pop() || `${doc.resoludocId}.pdf`;
        return { url: wpUrl, filename, expiresIn: 0 };
      }
      throw new NotFoundException('Fichier non disponible pour ce document');
    }

    const key = doc.fichier.minio_key;
    const internalUrl = await this.minioClient.presignedGetObject(this.bucket, key, 3600);
    const publicBase = this.config.get('MINIO_PUBLIC_URL', 'http://localhost:9000');
    const internalBase = `http://${this.config.get('MINIO_ENDPOINT', 'minio')}:${this.config.get('MINIO_PORT', 9000)}`;
    const url = internalUrl.replace(internalBase, publicBase);

    const filename = key.split('/').pop() || `${doc.resoludocId}.pdf`;
    return { url, filename, expiresIn: 3600 };
  }

  async create(dto: CreateDocumentDto): Promise<DocumentRecord> {
    const doc = await this.docModel.create(dto);
    await this.searchService.indexDocument(doc);
    return doc;
  }

  async update(id: string, dto: UpdateDocumentDto): Promise<DocumentRecord> {
    const doc = await this.docModel.findByIdAndUpdate(id, { $set: dto }, { new: true });
    if (!doc) throw new NotFoundException(`Document ${id} introuvable`);
    await this.searchService.indexDocument(doc);
    return doc;
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const doc = await this.docModel.findByIdAndDelete(id);
    if (!doc) throw new NotFoundException(`Document ${id} introuvable`);
    await this.searchService.deleteDocument(doc.resoludocId);
    return { deleted: true };
  }
}
