"""
Indexation Elasticsearch — index omvs_documents avec mapping complet
"""
import os
from loguru import logger
from elasticsearch import Elasticsearch, helpers
from elasticsearch.exceptions import RequestError

INDEX_NAME = 'omvs_documents'
BATCH_SIZE = 200

MAPPING = {
    'mappings': {
        'properties': {
            'resoludocId':       {'type': 'keyword'},
            'source_site':       {'type': 'keyword'},
            'titre':             {'type': 'text', 'analyzer': 'french', 'fields': {'keyword': {'type': 'keyword'}}},
            'resume':            {'type': 'text', 'analyzer': 'french'},
            'dateEdition':       {'type': 'date', 'format': 'yyyy-MM-dd||yyyy||epoch_millis'},
            'type':              {'type': 'keyword'},
            'collection':        {'type': 'keyword'},
            'source_collection': {'type': 'keyword'},
            'categories':        {'type': 'text', 'analyzer': 'french', 'fields': {'keyword': {'type': 'keyword'}}},
            'langue':            {'type': 'keyword'},
            'auteurs':           {'type': 'text', 'fields': {'keyword': {'type': 'keyword'}}},
            'mots_cles':         {'type': 'text', 'analyzer': 'french', 'fields': {'keyword': {'type': 'keyword'}}},
            'pays_associes':     {'type': 'keyword'},
            'num_accession':     {'type': 'keyword'},
            'localisation':      {'type': 'keyword'},
            'editeur':           {'type': 'keyword'},
            'isbn':              {'type': 'keyword'},
            'acces_chatbot':     {'type': 'keyword'},
            'indexe_es':         {'type': 'boolean'},
            'created_at':        {'type': 'date'},
            'updated_at':        {'type': 'date'},
        }
    },
    'settings': {
        'number_of_shards': 1,
        'number_of_replicas': 0,
        'analysis': {
            'analyzer': {
                'french': {
                    'tokenizer': 'standard',
                    'filter': ['lowercase', 'french_stop', 'french_stemmer'],
                }
            },
            'filter': {
                'french_stop': {'type': 'stop', 'stopwords': '_french_'},
                'french_stemmer': {'type': 'stemmer', 'language': 'french'},
            }
        }
    }
}


def _get_es_client() -> Elasticsearch:
    node = os.getenv('ELASTICSEARCH_NODE', 'http://elasticsearch:9200')
    return Elasticsearch(node, request_timeout=30)


def _ensure_index(es: Elasticsearch):
    try:
        if not es.indices.exists(index=INDEX_NAME):
            es.indices.create(index=INDEX_NAME, body=MAPPING)
            logger.info(f"Index ES '{INDEX_NAME}' créé")
        else:
            logger.info(f"Index ES '{INDEX_NAME}' existe déjà")
    except RequestError as e:
        logger.warning(f"Erreur création index ES : {e}")


def _doc_to_es(doc: dict) -> dict:
    return {
        'resoludocId':       doc.get('resoludocId'),
        'source_site':       doc.get('source_site', ''),
        'titre':             doc.get('titre', ''),
        'resume':            doc.get('resume', ''),
        'dateEdition':       doc.get('dateEdition'),
        'type':              doc.get('type', 'document'),
        'collection':        doc.get('collection', ''),
        'source_collection': doc.get('source_collection', ''),
        'categories':        doc.get('categories', []),
        'langue':            doc.get('langue', 'fr'),
        'auteurs':           doc.get('auteurs', []),
        'mots_cles':         doc.get('mots_cles', []),
        'pays_associes':     doc.get('pays_associes', []),
        'num_accession':     doc.get('num_accession', ''),
        'localisation':      doc.get('localisation', ''),
        'editeur':           doc.get('editeur', ''),
        'isbn':              doc.get('isbn', ''),
        'acces_chatbot':     doc.get('acces_chatbot', 'public'),
        'indexe_es':         True,
        'created_at':        doc.get('created_at'),
        'updated_at':        doc.get('updated_at'),
    }


def index(docs: list[dict], progress_cb=None) -> dict:
    """Indexe tous les documents dans Elasticsearch."""
    es = _get_es_client()

    try:
        es.info()
    except Exception as e:
        logger.error(f"Elasticsearch inaccessible : {e}")
        if progress_cb:
            progress_cb('index_es', 'error', f"ES inaccessible : {e}", 0, len(docs))
        return {'indexed': 0, 'errors': len(docs)}

    _ensure_index(es)

    total = len(docs)
    indexed = 0
    errors = 0

    if progress_cb:
        progress_cb('index_es', 'start', f"Indexation ES de {total} documents", 0, total)

    for batch_start in range(0, total, BATCH_SIZE):
        batch = docs[batch_start: batch_start + BATCH_SIZE]
        actions = [
            {
                '_index': INDEX_NAME,
                '_id': doc['resoludocId'],
                '_source': _doc_to_es(doc),
            }
            for doc in batch
        ]
        try:
            success, failed = helpers.bulk(es, actions, raise_on_error=False)
            indexed += success
            errors += len(failed)
            if failed:
                logger.warning(f"ES batch {batch_start}: {len(failed)} erreurs")
        except Exception as e:
            errors += len(batch)
            logger.error(f"ES batch {batch_start} échoué : {e}")

        done = min(batch_start + BATCH_SIZE, total)
        if progress_cb:
            progress_cb('index_es', 'progress', f"ES : {done}/{total}", done, total)

    es.indices.refresh(index=INDEX_NAME)
    es.close()

    summary = {'indexed': indexed, 'errors': errors, 'total': total}
    logger.success(f"Elasticsearch : {indexed} indexés, {errors} erreurs")

    if progress_cb:
        progress_cb('index_es', 'done', f"ES : {indexed} documents indexés", total, total)

    return summary
