import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CollectionRecord = HydratedDocument<CollectionDoc>;

@Schema({ timestamps: true, collection: 'collections' })
export class CollectionDoc {
  @Prop({ required: true })
  nom: string;

  @Prop({ required: true, unique: true, index: true })
  slug: string;

  @Prop()
  description: string;

  @Prop({ default: '📁' })
  icone: string;

  @Prop({ default: '#1a6b3a' })
  couleur: string;

  @Prop({
    enum: ['photo', 'video', 'audio', 'document', 'carte', 'magazine', 'discours', 'convention'],
    index: true,
  })
  type: string;

  @Prop({
    type: [{ nom: String, slug: String, sous_categories: [String] }],
    _id: false,
    default: [],
  })
  categories: { nom: string; slug: string; sous_categories: string[] }[];

  @Prop({ default: 'public', enum: ['public', 'interne', 'exclu'] })
  acces_chatbot: string;

  @Prop()
  cover_key: string;

  @Prop({ default: 0 })
  ordre: number;
}

export const CollectionSchema = SchemaFactory.createForClass(CollectionDoc);
