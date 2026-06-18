#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════════
# setup-vps.sh — Bootstrap VPS Ubuntu 22.04 pour OMVS Platform
#
# Usage (sur le VPS) :
#   wget -O setup.sh https://raw.githubusercontent.com/SEYDOUD/omvs-plateform/main/scripts/setup-vps.sh
#   DOMAIN=yourdomain.com bash setup.sh
# ═══════════════════════════════════════════════════════════════════════════════
set -euo pipefail

DOMAIN="${DOMAIN:-yourdomain.com}"
REPO_URL="https://github.com/SEYDOUD/omvs-plateform.git"
CLONE_DIR="/opt/omvs-plateform"
APP_DIR="$CLONE_DIR/omvs-platform"

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║    OMVS Platform — Setup VPS                            ║"
echo "║    Domaine : $DOMAIN"
echo "╚══════════════════════════════════════════════════════════╝"
echo ""

# ── 1. Mise à jour système ────────────────────────────────────────────────────
echo "→ [1/8] Mise à jour système..."
apt-get update -q && apt-get upgrade -y -q
apt-get install -y -q git curl wget ufw fail2ban htop net-tools

# ── 2. Docker ─────────────────────────────────────────────────────────────────
echo "→ [2/8] Installation Docker..."
if ! command -v docker &>/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
if ! docker compose version &>/dev/null; then
  apt-get install -y docker-compose-plugin
fi
echo "   Docker $(docker --version | cut -d' ' -f3)"

# ── 3. Firewall UFW ───────────────────────────────────────────────────────────
echo "→ [3/8] Firewall..."
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow ssh
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'
ufw --force enable

# ── 4. Cloner le dépôt ───────────────────────────────────────────────────────
echo "→ [4/8] Clonage du dépôt..."
if [ ! -d "$CLONE_DIR/.git" ]; then
  git clone "$REPO_URL" "$CLONE_DIR"
else
  cd "$CLONE_DIR" && git pull origin main
fi

# ── 5. Configurer .env.prod ───────────────────────────────────────────────────
echo "→ [5/8] Configuration .env.prod..."
if [ ! -f "$APP_DIR/.env.prod" ]; then
  cp "$APP_DIR/.env.prod.example" "$APP_DIR/.env.prod"
  sed -i "s/yourdomain.com/$DOMAIN/g" "$APP_DIR/.env.prod"
  echo ""
  echo "  ⚠️  IMPORTANT : Edite le fichier .env.prod avec tes vraies valeurs !"
  echo "     nano $APP_DIR/.env.prod"
  echo ""
fi

# ── 6. Générer la clé SSH pour GitHub Actions ─────────────────────────────────
echo "→ [6/8] Génération clé SSH de déploiement..."
if [ ! -f ~/.ssh/omvs_deploy_key ]; then
  ssh-keygen -t ed25519 -C "github-actions@$DOMAIN" \
    -f ~/.ssh/omvs_deploy_key -N ""
  cat ~/.ssh/omvs_deploy_key.pub >> ~/.ssh/authorized_keys
  chmod 600 ~/.ssh/authorized_keys
fi

echo ""
echo "  ╔════════════════════════════════════════════════════════╗"
echo "  ║  Copie cette clé dans GitHub Secrets → VPS_SSH_KEY   ║"
echo "  ╚════════════════════════════════════════════════════════╝"
cat ~/.ssh/omvs_deploy_key
echo ""

# ── 7. Certificat SSL ─────────────────────────────────────────────────────────
echo "→ [7/8] Certificat SSL (Let's Encrypt)..."
if ! command -v certbot &>/dev/null; then
  apt-get install -y certbot
fi
echo "   Quand le DNS $DOMAIN → ce VPS, lance :"
echo "   certbot certonly --standalone -d $DOMAIN -d www.$DOMAIN --email admin@$DOMAIN --agree-tos -n"

# ── 8. Démarrer les services de données ───────────────────────────────────────
echo "→ [8/8] Démarrage services de données persistants..."
cd "$APP_DIR"
if [ -f "$APP_DIR/.env.prod" ]; then
  docker compose -f docker-compose.prod.yml --env-file .env.prod up -d \
    mongodb elasticsearch qdrant redis minio 2>&1 | tail -5
fi

echo ""
echo "╔══════════════════════════════════════════════════════════╗"
echo "║  ✅ Setup terminé !                                      ║"
echo "╠══════════════════════════════════════════════════════════╣"
echo "║  Prochaines étapes :                                     ║"
echo "║  1. Éditer : nano $APP_DIR/.env.prod"
echo "║  2. DNS $DOMAIN → $(curl -s ifconfig.me 2>/dev/null || echo 'CE_VPS')"
echo "║  3. SSL : certbot certonly --standalone -d $DOMAIN"
echo "║  4. GitHub Secrets : VPS_HOST, VPS_USER, VPS_SSH_KEY"
echo "║  5. git push origin main → 🚀 deploy automatique"
echo "╚══════════════════════════════════════════════════════════╝"
