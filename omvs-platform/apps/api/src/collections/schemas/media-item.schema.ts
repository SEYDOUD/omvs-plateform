import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import * as mongoose from 'mongoose';

export type MediaItemRecord = HydratedDocument<MediaItemDoc>;

@Schema({ timestamps: true, collection: 'media_items' })
export class MediaItemDoc {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'CollectionDoc', required: true })
  collection_id: mongoose.Types.ObjectId;

  @Prop({ index: true })
  collection_slug: string;

  @Prop({ required: true })
  titre: string;

  @Prop()
  description: string;

  @Prop({ index: true })
  categorie: string;

  @Prop()
  sous_categorie: string;

  @Prop([String])
  tags: string[];

  @Prop({ enum: ['photo', 'video', 'audio', 'document', 'carte'], index: true })
  type: string;

  @Prop({
    type: {
      minio_key:     String,
      mime_type:     String,
      taille:        Number,
      largeur:       Number,
      hauteur:       Number,
      duree:         Number,
      thumbnail_key: String,
    },
    _id: false,
  })
  fichier: {
    minio_key:      string;
    mime_type?:     string;
    taille?:        number;
    largeur?:       number;
    hauteur?:       number;
    duree?:         number;
    thumbnail_key?: string;
  };

  @Prop()
  date: Date;

  @Prop({ default: 'public', enum: ['public', 'interne', 'exclu'] })
  acces_chatbot: string;

  @Prop({ default: 0 })
  ordre: number;
}

export const MediaItemSchema = SchemaFactory.createForClass(MediaItemDoc);
