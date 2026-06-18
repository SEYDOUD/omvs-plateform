"""
Validation post-migration → génère migration_report.json
Vérifie : comptages, intégrité, cohérence entre MongoDB / ES / Qdrant / MinIO
"""
import os
import json
from datetime import datetime
from loguru import logger
from pymongo import MongoClient
from elasticsearch import Elasticsearch
from qdrant_client import QdrantClient
from minio import Minio

REPORT_PATH = os.path.join(os.path.dirname(__file__), 'migration_report.json')
ES_INDEX = 'omvs_documents'
QDRANT_COLLECTION = os.getenv('QDRANT_COLLECTION', 'omvs_documents')
BUCKET = os.getenv('MINIO_BUCKET', 'omvs-documents')


def _count_mongo(uri: str, db_name: str) -> dict:
    try:
        client = MongoClient(uri, serverSelectionTimeoutMS=5000)
        db = client[db_name]
        col = db['documents']
        total = col.count_documents({})
        by_type = list(col.aggregate([
            {'$group': {'_id': '$type', 'count': {'$sum': 1}}}
        ]))
        by_source = list(col.aggregate([
            {'$group': {'_id': '$source_collection', 'count': {'$sum': 1}}}
        ]))
        by_acces = list(col.aggregate([
            {'$group': {'_id': '$acces_chatbot', 'count': {'$sum': 1}}}
        ]))
        by_site = list(col.aggregate([
            {'$group': {'_id': '$source_site', 'count': {'$sum': 1}}}
        ]))

        # Collections Digitales → collections + media_items
        nb_collections = db['collections'].count_documents({'source': 'migration-wp'})
        nb_media_items = db['media_items'].count_documents({})
        by_collection = list(db['media_items'].aggregate([
            {'$group': {'_id': '$collection_slug', 'count': {'$sum': 1}}}
        ]))

        client.close()
        return {
            'status': 'ok',
            'total': total,
            'by_type': {r['_id']: r['count'] for r in by_type},
            'by_source': {r['_id']: r['count'] for r in by_source},
            'by_acces_chatbot': {r['_id']: r['count'] for r in by_acces},
            'by_source_site': {r['_id']: r['count'] for r in by_site},
            'collections_digitales': {
                'collections': nb_collections,
                'media_items': nb_media_items,
                'by_collection': {r['_id']: r['count'] for r in by_collection},
            },
        }
    except Exception as e:
        return {'status': 'error', 'error': str(e), 'total': 0}


def _count_es(node: str) -> dict:
    try:
        es = Elasticsearch(node, request_timeout=10)
        if not es.indices.exists(index=ES_INDEX):
            return {'status': 'ok', 'total': 0, 'note': 'index absent'}
        count = es.count(index=ES_INDEX)['count']
        es.close()
        return {'status': 'ok', 'total': count}
    except Exception as e:
        return {'status': 'error', 'error': str(e), 'total': 0}


def _count_qdrant(url: str) -> dict:
    try:
        client = QdrantClient(url=url, timeout=10)
        collections = [c.name for c in client.get_collections().collections]
        if QDRANT_COLLECTION not in collections:
            return {'status': 'ok', 'total_points': 0, 'note': 'collection absente'}
        info = client.get_collection(QDRANT_COLLECTION)
        total = info.points_count
        client.close()
        return {'status': 'ok', 'total_points': total}
    except Exception as e:
        return {'status': 'error', 'error': str(e), 'total_points': 0}


def _count_minio(endpoint: str, port: int, user: str, password: str, ssl: bool) -> dict:
    try:
        client = Minio(
            f"{endpoint}:{port}",
            access_key=user,
            secret_key=password,
            secure=ssl,
        )
        if not client.bucket_exists(BUCKET):
            return {'status': 'ok', 'total_objects': 0, 'note': 'bucket absent'}
        objects = list(client.list_objects(BUCKET, recursive=True))
        total_size = sum(o.size or 0 for o in objects)
        return {
            'status': 'ok',
            'total_objects': len(objects),
            'total_size_mb': round(total_size / 1_000_000, 2),
        }
    except Exception as e:
        return {'status': 'error', 'error': str(e), 'total_objects': 0}


def _check_integrity(mongo_total: int, es_total: int) -> list[str]:
    warnings = []
    if mongo_total == 0:
        warnings.append("CRITIQUE: Aucun document dans MongoDB")
    if es_total == 0:
        warnings.append("AVERTISSEMENT: Aucun document dans Elasticsearch")
    if mongo_total > 0 and es_total > 0:
        delta = abs(mongo_total - es_total)
        pct = delta / mongo_total * 100
        if pct > 5:
            warnings.append(
                f"AVERTISSEMENT: Écart MongoDB/ES > 5% ({mongo_total} vs {es_total})"
            )
    return warnings


def validate(pipeline_stats: dict | None = None, progress_cb=None) -> dict:
    uri = os.getenv('MONGODB_URI', 'mongodb://omvs_admin:omvs_password_dev@mongodb:27017/omvs_db?authSource=admin')
    db_name = os.getenv('MONGO_DB', 'omvs_db')
    es_node = os.getenv('ELASTICSEARCH_NODE', 'http://elasticsearch:9200')
    qdrant_url = os.getenv('QDRANT_URL', 'http://qdrant:6333')
    minio_endpoint = os.getenv('MINIO_ENDPOINT', 'minio')
    minio_port = int(os.getenv('MINIO_PORT', '9000'))
    minio_user = os.getenv('MINIO_USER', 'omvs_minio')
    minio_pass = os.getenv('MINIO_PASSWORD', 'omvs_minio_dev')
    minio_ssl = os.getenv('MINIO_USE_SSL', 'false').lower() == 'true'

    if progress_cb:
        progress_cb('validate', 'start', "Vérification de l'intégrité des données...", 0, 4)

    mongo_stats = _count_mongo(uri, db_name)
    if progress_cb:
        progress_cb('validate', 'progress', "MongoDB vérifié", 1, 4)

    es_stats = _count_es(es_node)
    if progress_cb:
        progress_cb('validate', 'progress', "Elasticsearch vérifié", 2, 4)

    qdrant_stats = _count_qdrant(qdrant_url)
    if progress_cb:
        progress_cb('validate', 'progress', "Qdrant vérifié", 3, 4)

    minio_stats = _count_minio(minio_endpoint, minio_port, minio_user, minio_pass, minio_ssl)
    if progress_cb:
        progress_cb('validate', 'progress', "MinIO vérifié", 4, 4)

    warnings = _check_integrity(
        mongo_stats.get('total', 0),
        es_stats.get('total', 0),
    )

    report = {
        'migration_date': datetime.utcnow().isoformat(),
        'status': 'error' if any('CRITIQUE' in w for w in warnings) else 'success',
        'warnings': warnings,
        'mongodb': mongo_stats,
        'elasticsearch': es_stats,
        'qdrant': qdrant_stats,
        'minio': minio_stats,
        'pipeline_stats': pipeline_stats or {},
        'summary': {
            'documents_mongodb': mongo_stats.get('total', 0),
            'documents_elasticsearch': es_stats.get('total', 0),
            'chunks_qdrant': qdrant_stats.get('total_points', 0),
            'fichiers_minio': minio_stats.get('total_objects', 0),
            'collections_digitales': mongo_stats.get('collections_digitales', {}),
        },
    }

    # Sauvegarder le rapport
    try:
        with open(REPORT_PATH, 'w', encoding='utf-8') as f:
            json.dump(report, f, ensure_ascii=False, indent=2)
        logger.success(f"Rapport de migration écrit : {REPORT_PATH}")
    except Exception as e:
        logger.error(f"Impossible d'écrire le rapport : {e}")

    if progress_cb:
        status_msg = "Migration validée avec succès" if not warnings else f"Migration avec {len(warnings)} avertissement(s)"
        progress_cb('validate', 'done', status_msg, 4, 4)

    return report
