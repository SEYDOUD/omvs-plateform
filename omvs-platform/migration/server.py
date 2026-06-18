"""
Daemon Redis — écoute les commandes de migration sur 'migration:cmd'
Lance le pipeline ETL quand il reçoit {action: 'start'}
"""
import os
import json
import threading
import time
from loguru import logger
from dotenv import load_dotenv

load_dotenv()

import redis as redis_lib

REDIS_HOST = os.getenv('REDIS_HOST', 'redis')
REDIS_PORT = int(os.getenv('REDIS_PORT', '6379'))
REDIS_PASSWORD = os.getenv('REDIS_PASSWORD', 'omvs_redis_dev')
CMD_CHANNEL = 'migration:cmd'
STATUS_KEY = 'migration:status'

_pipeline_running = False


def get_redis() -> redis_lib.Redis:
    return redis_lib.Redis(
        host=REDIS_HOST, port=REDIS_PORT,
        password=REDIS_PASSWORD, decode_responses=True,
    )


def _wait_for_redis(max_retries=20, delay=3):
    for attempt in range(max_retries):
        try:
            r = get_redis()
            r.ping()
            r.close()
            logger.info("Redis connecté")
            return True
        except Exception as e:
            logger.warning(f"Redis non disponible (tentative {attempt+1}/{max_retries}): {e}")
            time.sleep(delay)
    return False


def run_pipeline_thread():
    global _pipeline_running
    try:
        import main as pipeline
        pipeline.run_pipeline()
    except Exception as e:
        logger.exception(f"Erreur pipeline thread : {e}")
    finally:
        _pipeline_running = False


def listen():
    global _pipeline_running

    if not _wait_for_redis():
        logger.error("Impossible de se connecter à Redis. Arrêt.")
        return

    r = get_redis()
    r.set(STATUS_KEY, 'idle')

    pubsub = r.pubsub()
    pubsub.subscribe(CMD_CHANNEL)

    logger.info(f"Serveur migration en écoute sur canal Redis '{CMD_CHANNEL}'")

    for message in pubsub.listen():
        if message['type'] != 'message':
            continue

        try:
            cmd = json.loads(message['data'])
        except Exception:
            continue

        action = cmd.get('action')
        logger.info(f"Commande reçue : {action}")

        if action == 'start':
            if _pipeline_running:
                logger.warning("Pipeline déjà en cours, commande ignorée")
                continue
            _pipeline_running = True
            thread = threading.Thread(target=run_pipeline_thread, daemon=True)
            thread.start()

        elif action == 'status':
            status = r.get(STATUS_KEY) or 'idle'
            logger.info(f"Statut actuel : {status}")

        elif action == 'stop':
            r_tmp = get_redis()
            r_tmp.set('migration:stop', '1')
            r_tmp.set(STATUS_KEY, 'stopping')
            r_tmp.close()
            logger.warning("Signal d'arrêt envoyé au pipeline en cours")

        elif action == 'reset':
            r.set(STATUS_KEY, 'idle')
            r.delete('migration:stop')
            _pipeline_running = False
            logger.info("Statut remis à idle")

    pubsub.close()
    r.close()


if __name__ == '__main__':
    logger.info("Démarrage du serveur de migration OMVS")
    listen()
