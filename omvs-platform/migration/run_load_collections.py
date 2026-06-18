"""
Script standalone — injecte les documents Collections Digitales déjà en MongoDB
(collection 'documents') dans 'collections' + 'media_items'.

Usage :
  python run_load_collections.py

À lancer APRÈS une migration complète quand on veut alimenter les Collections
sans relancer tout le pipeline ETL.
"""
import os
from datetime import datetime
from loguru import logger
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

# ── Paramètres ────────────────────────────────────────────────────────────────
MONGODB_URI = os.getenv(
    'MONGODB_URI',
    'mongodb://omvs_admin:omvs_password_dev@mongodb:27017/omvs_db?authSource=admin',
)
MONGO_DB = os.getenv('MONGO_DB', 'omvs_db')


def _read_existing_docs() -> list[dict]:
    """Lit les documents Collections Digitales depuis la collection 'documents'."""
    client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=10_000)
    db = client[MONGO_DB]

    docs = list(db['documents'].find(
        {'source_site': 'collections-digitales'},
        {
            '_id': 0,
            'resoludocId': 1,
            'wp_post_id': 1,
            'source_site': 1,
            'titre': 1,
            'resume': 1,
            'dateEdition': 1,
            'collection': 1,
            'categories': 1,
            'mots_cles': 1,
            'acces_chatbot': 1,
            'fichier': 1,
        },
    ))
    client.close()
    logger.info(f"[read] {len(docs)} documents Collections Digitales lus depuis MongoDB")
    return docs


def main():
    logger.info("=== run_load_collections.py : Injection Collections Digitales ===")

    docs = _read_existing_docs()
    if not docs:
        logger.error("Aucun document Collections Digitales trouvé dans MongoDB 'documents'.")
        logger.error("Lancez d'abord une migration complète.")
        return

    import load_collections

    def cb(step, status, msg, count, total):
        pct = round(count / total * 100, 1) if total > 0 else 0
        logger.info(f"[{step}][{status}] {msg} ({pct}%)")

    stats = load_collections.load(docs, progress_cb=cb)
    logger.success(f"Terminé : {stats}")


if __name__ == '__main__':
    main()
