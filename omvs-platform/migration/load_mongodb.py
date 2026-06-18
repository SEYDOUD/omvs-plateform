"""
Chargement en lot dans MongoDB — upsert sur resoludocId (batch de 100)
"""
import os
from loguru import logger
from pymongo import MongoClient, UpdateOne
from pymongo.errors import BulkWriteError

BATCH_SIZE = 100


def load(docs: list[dict], progress_cb=None) -> dict:
    """
    Insère / met à jour les documents dans MongoDB.
    Retourne un résumé {inserted, updated, errors}.
    """
    uri = os.getenv('MONGODB_URI', 'mongodb://omvs_admin:omvs_password_dev@mongodb:27017/omvs_db?authSource=admin')
    client = MongoClient(uri, serverSelectionTimeoutMS=10_000)
    db = client[os.getenv('MONGO_DB', 'omvs_db')]
    collection = db['documents']

    # Index sur resoludocId pour les upserts rapides
    collection.create_index('resoludocId', unique=True, background=True)
    collection.create_index('type', background=True)
    collection.create_index('source_collection', background=True)
    collection.create_index('acces_chatbot', background=True)
    collection.create_index('langue', background=True)

    total = len(docs)
    inserted = 0
    updated = 0
    errors = 0

    if progress_cb:
        progress_cb('load_mongodb', 'start', f"Chargement de {total} documents en MongoDB", 0, total)

    for batch_start in range(0, total, BATCH_SIZE):
        batch = docs[batch_start: batch_start + BATCH_SIZE]
        operations = [
            UpdateOne(
                {'resoludocId': doc['resoludocId']},
                {'$set': doc},
                upsert=True,
            )
            for doc in batch
        ]
        try:
            result = collection.bulk_write(operations, ordered=False)
            inserted += result.upserted_count
            updated += result.modified_count
        except BulkWriteError as bwe:
            errors += len(bwe.details.get('writeErrors', []))
            logger.warning(f"BulkWrite partiel — batch {batch_start}: {bwe.details}")

        done = min(batch_start + BATCH_SIZE, total)
        if progress_cb:
            progress_cb('load_mongodb', 'progress',
                        f"MongoDB : {done}/{total} documents", done, total)

    client.close()

    summary = {'inserted': inserted, 'updated': updated, 'errors': errors, 'total': total}
    logger.success(f"MongoDB chargé : {inserted} insérés, {updated} mis à jour, {errors} erreurs")

    if progress_cb:
        progress_cb('load_mongodb', 'done',
                    f"MongoDB : {inserted} insérés, {updated} mis à jour", total, total)

    return summary
