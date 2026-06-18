import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type DocumentRecord = HydratedDocument<DocumentDoc>;

@Schema({ timestamps: true, collection: 'documents' })
export class DocumentDoc {
  @Prop({ required: true, unique: true, index: true })
  resoludocId: string;

  @Prop({ required: true })
  titre: string;

  @Prop()
  resume: string;

  @Prop()
  dateEdition: Date;

  @Prop({ index: true })
  type: string;

  @Prop()
  collection: string;

  @Prop({ index: true })
  source_collection: string;

  // 'collections-digitales' | 'cda-omvs' — site WordPress d'origine
  @Prop({ index: true })
  source_site: string;

  @Prop({ index: true })
  langue: string;

  @Prop([String])
  auteurs: string[];

  @Prop([String])
  mots_cles: string[];

  // Thématiques / sujets documentaires (taxonomie 'category' WordPress)
  @Prop([String])
  categories: string[];

  // Pays membres associés au document (taxonomie 'pays' du CDA)
  @Prop({ type: [String], index: true })
  pays_associes: string[];

  // ── Champs bibliographiques (système bibliothèque CDA) ──────────────────
  @Prop()
  num_accession: string;

  @Prop()
  localisation: string;

  @Prop()
  editeur: string;

  @Prop()
  ville_edition: string;

  @Prop()
  collation: string;

  @Prop()
  isbn: string;

  // Date d'édition bibliographique (peut différer de dateEdition = date WP)
  @Prop()
  date_edition: string;

  @Prop({ default: 0 })
  vues_wp: number;

  @Prop({ default: 'public', enum: ['public', 'interne', 'exclu'], index: true })
  acces_chatbot: string;

  @Prop({
    type: { minio_key: String, url: String, url_wordpress: String, taille: Number, format: String, mime_type: String },
    _id: false,
  })
  fichier: {
    minio_key?: string;
    url?: string;
    url_wordpress?: string;
    taille?: number;
    format?: string;
    mime_type?: string;
  };

  @Prop({ default: false })
  indexe_es: boolean;

  @Prop({ default: false })
  indexe_qdrant: boolean;
}

export const DocumentSchema = SchemaFactory.createForClass(DocumentDoc);
