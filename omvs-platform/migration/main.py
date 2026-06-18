"""
Orchestrateur principal du pipeline ETL OMVS
Publie la progression sur Redis channel 'migration:progress'
"""
import os
import json
import time
from datetime import datetime
from loguru import logger
from dotenv import load_dotenv

load_dotenv()

import redis as redis_lib
import extract_wordpress
import transform as transform_module
import load_mongodb
import load_collections
import index_elasticsearch
import vectorize_qdrant
import migrate_media
import validate as validate_module

REDIS_HOST = os.getenv('REDIS_HOST', 'redis')
REDIS_PORT = int(os.getenv('REDIS_PORT', '6379'))
REDIS_PASSWORD = os.getenv('REDIS_PASSWORD', 'omvs_redis_dev')
PROGRESS_CHANNEL = 'migration:progress'
STATUS_KEY = 'migration:status'
REPORT_KEY = 'migration:last_report'


def get_redis() -> redis_lib.Redis:
    return redis_lib.Redis(
        host=REDIS_HOST, port=REDIS_PORT,
        password=REDIS_PASSWORD, decode_responses=True,
    )


def publish_event(r: redis_lib.Redis, step: str, status: str,
                  message: str, count: int, total: int):
    percent = round((count / total * 100) if total > 0 else 0, 1)
    event = {
        'step': step,
        'status': status,
        'message': message,
        'count': count,
        'total': total,
        'percent': percent,
        'timestamp': datetime.utcnow().isoformat(),
    }
    try:
        r.publish(PROGRESS_CHANNEL, json.dumps(event))
        logger.info(f"[{step}][{status}] {message} ({percent}%)")
    except Exception as e:
        logger.warning(f"Redis publish error : {e}")


def run_pipeline():
    r = get_redis()
    r.set(STATUS_KEY, 'running')
    r.delete('migration:stop')  # Réinitialise tout signal d'arrêt précédent

    pipeline_stats = {}
    start_time = time.time()

    def cb(step, status, message, count, total):
        publish_event(r, step, status, message, count, total)

    def user_stopped() -> bool:
        """Vérifie si l'utilisateur a demandé un arrêt via Redis."""
        try:
            return r.get('migration:stop') == '1'
        except Exception:
            return False

    def abort_pipeline():
        """Émet l'événement d'arrêt et remet le statut à idle."""
        r.set(STATUS_KEY, 'idle')
        r.delete('migration:stop')
        cb('pipeline', 'error', "Migration interrompue par l'utilisateur", 0, 1)
        logger.warning("Pipeline interrompu par l'utilisateur")

    try:
        # ── Étape 1 : Extraction ────────────────────────────────────────
        cb('extract', 'start', "Démarrage de l'extraction WordPress...", 0, 1)
        raw_posts = extract_wordpress.extract(progress_cb=cb)
        pipeline_stats['extracted'] = len(raw_posts)
        if user_stopped():
            return abort_pipeline()

        # ── Étape 2 : Transformation ────────────────────────────────────
        docs = transform_module.transform(raw_posts, progress_cb=cb)
        pipeline_stats['transformed'] = len(docs)
        if user_stopped():
            return abort_pipeline()

        # ── Étape 3 : Chargement MongoDB ────────────────────────────────
        mongo_stats = load_mongodb.load(docs, progress_cb=cb)
        pipeline_stats['mongodb'] = mongo_stats
        if user_stopped():
            return abort_pipeline()

        # ── Étape 4 : Migration médias → MinIO ──────────────────────────
        media_stats = migrate_media.migrate(docs, progress_cb=cb)
        pipeline_stats['media'] = media_stats
        if user_stopped():
            return abort_pipeline()

        # ── Étape 4b : Collections Digitales → collections + media_items ─
        # Seulement si des documents Collections Digitales existent dans le dump.
        # Si seul le dump CDA est fourni, on émet 'skipped' et on passe.
        cd_docs = [d for d in docs if d.get('source_site') == 'collections-digitales']
        if cd_docs:
            logger.info(f"{len(cd_docs)} docs Collections Digitales → chargement collections + media_items")
            collections_stats = load_collections.load(docs, progress_cb=cb)
        else:
            logger.info("Aucun document Collections Digitales — étape ignorée")
            cb('load_collections', 'skipped',
               'Aucun dump Collections Digitales fourni — étape ignorée', 0, 0)
            collections_stats = {'collections': 0, 'media_items': 0}
        pipeline_stats['collections_digitales'] = collections_stats
        if user_stopped():
            return abort_pipeline()

        # ── Étape 5 : Indexation Elasticsearch ──────────────────────────
        es_stats = index_elasticsearch.index(docs, progress_cb=cb)
        pipeline_stats['elasticsearch'] = es_stats
        if user_stopped():
            return abort_pipeline()

        # ── Étape 6 : Vectorisation Qdrant ──────────────────────────────
        qdrant_stats = vectorize_qdrant.vectorize(docs, progress_cb=cb)
        pipeline_stats['qdrant'] = qdrant_stats
        if user_stopped():
            return abort_pipeline()

        # ── Étape 7 : Validation ────────────────────────────────────────
        report = validate_module.validate(pipeline_stats, progress_cb=cb)
        pipeline_stats['duration_seconds'] = round(time.time() - start_time, 1)

        # Sauvegarder le rapport dans Redis
        r.set(REPORT_KEY, json.dumps(report))
        r.set(STATUS_KEY, 'done')

        cb('pipeline', 'done',
           f"Migration terminée en {pipeline_stats['duration_seconds']}s — "
           f"{pipeline_stats['transformed']} documents", 1, 1)

        logger.success(f"Pipeline terminé en {pipeline_stats['duration_seconds']}s")

    except Exception as e:
        logger.exception(f"Erreur pipeline : {e}")
        r.set(STATUS_KEY, 'error')
        cb('pipeline', 'error', f"Erreur fatale : {str(e)}", 0, 1)


if __name__ == '__main__':
    logger.info("Démarrage du pipeline ETL OMVS (mode direct)")
    run_pipeline()
