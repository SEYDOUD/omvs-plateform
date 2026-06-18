import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CollectionsController } from './collections.controller';
import { MediaController } from './media.controller';
import { CollectionsService } from './collections.service';
import { CollectionDoc, CollectionSchema } from './schemas/collection.schema';
import { MediaItemDoc, MediaItemSchema } from './schemas/media-item.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CollectionDoc.name, schema: CollectionSchema },
      { name: MediaItemDoc.name, schema: MediaItemSchema },
    ]),
  ],
  controllers: [CollectionsController, MediaController],
  providers: [CollectionsService],
  exports: [CollectionsService],
})
export class CollectionsModule {}
