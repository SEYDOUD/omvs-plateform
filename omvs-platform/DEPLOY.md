# Guide de déploiement — OMVS Platform

## Architecture

```
GitHub (code) → GitHub Actions (build) → GHCR (images) → VPS (prod)
```

Chaque `push` sur `main` déclenche automatiquement :
1. Build des 4 images Docker (API, Frontend, Chatbot, Migration)
2. Push vers GitHub Container Registry (`ghcr.io`)
3. SSH sur le VPS → pull des nouvelles images → redémarrage des services

---

## 1. Prérequis

- Un VPS Ubuntu 22.04+ (2+ vCPU, 4+ Go RAM recommandés)
- Un nom de domaine pointant vers le VPS
- Un dépôt GitHub

---

## 2. Setup initial du VPS (une seule fois)

```bash
# Sur le VPS :
DOMAIN=yourdomain.com bash <(curl -fsSL https://raw.githubusercontent.com/SEYDOUD/omvs-platform/main/scripts/setup-vps.sh)
```

Puis éditer `/opt/omvs-platform/.env.prod` avec les vraies valeurs.

---

## 3. Secrets GitHub à configurer

Dans ton dépôt GitHub → **Settings → Secrets and variables → Actions**

| Secret | Valeur |
|--------|--------|
| `VPS_HOST` | IP ou domaine du VPS |
| `VPS_USER` | `ubuntu` ou `root` |
| `VPS_SSH_KEY` | Clé privée SSH (contenu de `~/.ssh/deploy_key`) |
| `VPS_PORT` | `22` (optionnel, par défaut) |
| `NEXT_PUBLIC_API_URL` | `https://yourdomain.com/api` |
| `NEXT_PUBLIC_APP_URL` | `https://yourdomain.com` |
| `NEXT_PUBLIC_CHATBOT_WS_URL` | `wss://yourdomain.com/ws` |

> **Note** : `GITHUB_TOKEN` est fourni automatiquement par GitHub Actions — pas besoin de le créer.

### Générer la clé SSH de déploiement

```bash
# Sur ta machine locale :
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/omvs_deploy_key

# Copier la clé publique sur le VPS :
ssh-copy-id -i ~/.ssh/omvs_deploy_key.pub user@VPS_IP

# Copier la clé privée dans GitHub Secrets (VPS_SSH_KEY) :
cat ~/.ssh/omvs_deploy_key
```

---

## 4. Configurer le SSL (Let's Encrypt)

```bash
# Sur le VPS, après que le DNS pointe vers le VPS :
certbot certonly --standalone \
  -d yourdomain.com -d www.yourdomain.com \
  --email admin@yourdomain.com \
  --agree-tos --non-interactive

# Renouvellement automatique (cron déjà configuré par certbot) :
certbot renew --dry-run
```

---

## 5. Premier déploiement

```bash
# Sur le VPS :
cd /opt/omvs-platform

# Démarrer d'abord les services de données
docker compose -f docker-compose.prod.yml up -d \
  mongodb elasticsearch qdrant redis minio

# Puis démarrer Nginx
docker compose -f docker-compose.prod.yml up -d nginx
```

Ensuite, faire un `git push origin main` depuis ta machine locale → GitHub Actions déploie automatiquement.

---

## 6. Commandes utiles sur le VPS

```bash
cd /opt/omvs-platform

# Voir l'état des containers
docker compose -f docker-compose.prod.yml ps

# Logs en temps réel
docker compose -f docker-compose.prod.yml logs -f nextjs nestjs-api

# Redémarrer un service manuellement
docker compose -f docker-compose.prod.yml restart nestjs-api

# Mettre à jour manuellement sans CI/CD
docker compose -f docker-compose.prod.yml pull nextjs nestjs-api chatbot migration
docker compose -f docker-compose.prod.yml up -d --no-deps nextjs nestjs-api chatbot migration
```

---

## 7. Structure des images Docker

| Service | Image GHCR | Port interne |
|---------|-----------|-------------|
| Frontend | `ghcr.io/seydoud/omvs-platform/frontend:latest` | 3000 |
| API | `ghcr.io/seydoud/omvs-platform/api:latest` | 4000 |
| Chatbot | `ghcr.io/seydoud/omvs-platform/chatbot:latest` | 4001 |
| Migration | `ghcr.io/seydoud/omvs-platform/migration:latest` | — |

---

## 8. Routing Nginx (production)

| URL | Service |
|-----|---------|
| `https://yourdomain.com/` | Next.js Frontend |
| `https://yourdomain.com/api/` | NestJS API |
| `wss://yourdomain.com/ws/` | Chatbot WebSocket |
| `https://yourdomain.com/grafana/` | Grafana monitoring |
