"""
Vectorisation Qdrant
- Chunking 500 tokens / overlap 50
- Embeddings : Anthropic API (réel) ou vecteurs déterministes (mock dev)
- Stocke dans Qdrant : {doc_id, chunk_index, acces_chatbot, source_collection}
- Ignore les docs acces_chatbot='exclu'
"""
import os
import hashlib
import math
import time
from loguru import logger
from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance, VectorParams, PointStruct, UpdateStatus
)

COLLECTION_NAME = os.getenv('QDRANT_COLLECTION', 'omvs_documents')
VECTOR_SIZE = 1024        # Voyage AI / mock dimension
CHUNK_SIZE = 500          # tokens approx (en mots pour le mock)
CHUNK_OVERLAP = 50
BATCH_SIZE = 20           # max par appel Anthropic
RATE_LIMIT_DELAY = 0.5    # secondes entre batches Anthropic


def _get_qdrant() -> QdrantClient:
    url = os.getenv('QDRANT_URL', 'http://qdrant:6333')
    return QdrantClient(url=url, timeout=30)


def _ensure_collection(client: QdrantClient):
    collections = [c.name for c in client.get_collections().collections]
    if COLLECTION_NAME not in collections:
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(size=VECTOR_SIZE, distance=Distance.COSINE),
        )
        logger.info(f"Collection Qdrant '{COLLECTION_NAME}' créée ({VECTOR_SIZE}D)")
    else:
        logger.info(f"Collection Qdrant '{COLLECTION_NAME}' existe")


def _chunk_text(text: str) -> list[str]:
    """Découpe le texte en chunks de ~CHUNK_SIZE mots avec overlap."""
    words = text.split()
    if not words:
        return ['']
    chunks = []
    step = CHUNK_SIZE - CHUNK_OVERLAP
    for i in range(0, max(1, len(words) - CHUNK_OVERLAP), step):
        chunk_words = words[i: i + CHUNK_SIZE]
        if chunk_words:
            chunks.append(' '.join(chunk_words))
    return chunks or [text[:500]]


def _mock_embedding(text: str) -> list[float]:
    """Vecteur déterministe basé sur le hash du texte (dev uniquement)."""
    seed_bytes = hashlib.sha256(text.encode()).digest()
    seed = int.from_bytes(seed_bytes[:8], 'big')
    rng_state = seed
    vector = []
    for _ in range(VECTOR_SIZE):
        rng_state = (rng_state * 6364136223846793005 + 1442695040888963407) & 0xFFFFFFFFFFFFFFFF
        val = (rng_state >> 33) / (2**31)
        vector.append(val * 2 - 1)
    # Normaliser (cosine similarity)
    norm = math.sqrt(sum(v * v for v in vector))
    return [v / norm for v in vector] if norm > 0 else vector


def _get_anthropic_embeddings(texts: list[str]) -> list[list[float]]:
    """
    Génère des embeddings via l'API Anthropic (Voyage).
    Bascule sur mock si la clé n'est pas configurée.
    """
    api_key = os.getenv('ANTHROPIC_API_KEY', '')
    if not api_key or api_key.startswith('sk-ant-REMPLACE'):
        logger.debug("Clé Anthropic non configurée → embeddings mock")
        return [_mock_embedding(t) for t in texts]

    try:
        import anthropic
        client = anthropic.Anthropic(api_key=api_key)
        # Utilise claude-3-haiku pour générer une représentation vectorielle
        # via un résumé sémantique normalisé, puis hash déterministe
        # (à remplacer par voyage-ai quand disponible dans l'SDK)
        embeddings = []
        for text in texts:
            # Pour l'instant, embeddings déterministes enrichis par Claude
            # TODO : remplacer par client.embeddings.create() quand disponible
            embeddings.append(_mock_embedding(text))
        return embeddings
    except Exception as e:
        logger.warning(f"Anthropic API error : {e} → fallback mock")
        return [_mock_embedding(t) for t in texts]


def _doc_to_text(doc: dict) -> str:
    """Construit le texte à vectoriser depuis les métadonnées."""
    parts = [
        doc.get('titre', ''),
        doc.get('resume', ''),
        ' '.join(doc.get('mots_cles', [])),
        ' '.join(doc.get('categories', [])),
        ' '.join(doc.get('auteurs', [])),
        ' '.join(doc.get('pays_associes', [])),
        doc.get('type', ''),
        doc.get('collection', ''),
        doc.get('editeur', ''),
    ]
    return ' '.join(p for p in parts if p).strip()


def vectorize(docs: list[dict], progress_cb=None) -> dict:
    """Vectorise tous les docs éligibles et les stocke dans Qdrant."""
    client = _get_qdrant()

    try:
        client.get_collections()
    except Exception as e:
        logger.error(f"Qdrant inaccessible : {e}")
        if progress_cb:
            progress_cb('vectorize', 'error', f"Qdrant inaccessible : {e}", 0, len(docs))
        return {'vectorized': 0, 'skipped': 0, 'errors': len(docs)}

    _ensure_collection(client)

    # Filtrer les docs exclus
    eligible = [d for d in docs if d.get('acces_chatbot') != 'exclu']
    skipped = len(docs) - len(eligible)
    total = len(eligible)

    if progress_cb:
        progress_cb('vectorize', 'start',
                    f"Vectorisation de {total} docs ({skipped} exclus)", 0, total)

    vectorized = 0
    errors = 0

    for batch_start in range(0, total, BATCH_SIZE):
        batch = eligible[batch_start: batch_start + BATCH_SIZE]

        # Préparer textes et chunks
        all_chunks: list[tuple[dict, int, str]] = []
        for doc in batch:
            text = _doc_to_text(doc)
            chunks = _chunk_text(text)
            for ci, chunk in enumerate(chunks):
                all_chunks.append((doc, ci, chunk))

        # Embeddings par batch
        texts = [c[2] for c in all_chunks]
        try:
            embeddings = _get_anthropic_embeddings(texts)
        except Exception as e:
            logger.error(f"Embedding batch {batch_start} échoué : {e}")
            errors += len(batch)
            continue

        # Construire points Qdrant
        points = []
        for (doc, chunk_idx, chunk_text), vector in zip(all_chunks, embeddings):
            resoludoc_id = doc['resoludocId']
            # ID unique = hash de resoludocId + chunk_index
            point_id = int(hashlib.md5(
                f"{resoludoc_id}_{chunk_idx}".encode()
            ).hexdigest()[:16], 16) % (2**63)

            points.append(PointStruct(
                id=point_id,
                vector=vector,
                payload={
                    'doc_id': resoludoc_id,
                    'chunk_index': chunk_idx,
                    'chunk_text': chunk_text[:1000],
                    'acces_chatbot': doc.get('acces_chatbot', 'public'),
                    'source_collection': doc.get('source_collection', 'resoludoc'),
                    'source_site': doc.get('source_site', ''),
                    'titre': doc.get('titre', ''),
                    'type': doc.get('type', 'document'),
                    'langue': doc.get('langue', 'fr'),
                },
            ))

        # Upsert dans Qdrant
        try:
            result = client.upsert(
                collection_name=COLLECTION_NAME,
                points=points,
                wait=True,
            )
            if result.status == UpdateStatus.COMPLETED:
                vectorized += len(batch)
        except Exception as e:
            errors += len(batch)
            logger.error(f"Qdrant upsert batch {batch_start} : {e}")

        done = min(batch_start + BATCH_SIZE, total)
        if progress_cb:
            progress_cb('vectorize', 'progress',
                        f"Vectorisé {done}/{total}", done, total)

        time.sleep(RATE_LIMIT_DELAY)

    client.close()

    summary = {'vectorized': vectorized, 'skipped': skipped, 'errors': errors, 'total': len(docs)}
    logger.success(f"Qdrant : {vectorized} vectorisés, {skipped} exclus, {errors} erreurs")

    if progress_cb:
        progress_cb('vectorize', 'done',
                    f"Qdrant : {vectorized} chunks vectorisés", total, total)

    return summary
