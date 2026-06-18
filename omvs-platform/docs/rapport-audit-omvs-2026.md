# RAPPORT D'AUDIT TECHNIQUE ET FONCTIONNEL
## Refonte des Portails Documentaires de l'OMVS
### OMVSDOC & Collections Digitales — Intégration de l'Intelligence Artificielle Générative

---

**Commanditaire :** Organisation pour la Mise en Valeur du fleuve Sénégal (OMVS)  
**Prestataire :** Dariss Consulting  
**Référence mission :** Refonte des portails CDA + introduction IA générative  
**Date de démarrage de la mission :** 03 juin 2026  
**Date du rapport :** 18 juin 2026  
**Remise contractuelle :** au plus tard le 24 juin 2026 (J+21 du démarrage)  
**Version :** 1.0 — Soumis à validation  
**Statut :** Confidentiel — Usage interne OMVS / Dariss Consulting

---

## TABLE DES MATIÈRES

1. Résumé exécutif
2. Contexte et périmètre de la mission
3. **Définition : Plateforme Documentaire Unifiée OMVS**
4. État des lieux des systèmes existants
   - 4.1 Portail OMVSDOC (CDA-OMVS)
   - 4.2 Portail Collections Digitales
   - 4.3 Infrastructure actuelle
   - 4.4 Analyse fonctionnelle et usages
   - 4.5 Synthèse SWOT
5. Nouvelle architecture proposée
   - 5.1 Vision et principes directeurs
   - 5.2 Architecture technique détaillée
   - 5.3 Architecture fonctionnelle
   - 5.4 Intégration IA générative
   - 5.5 Processus de validation inclusive
6. Recommandations
7. Retroplanning révisé (incluant Audit, Formation, Déploiement)
8. Jalons contractuels et paiements
9. Conclusion

---

## 1. RÉSUMÉ EXÉCUTIF

L'Organisation pour la Mise en Valeur du fleuve Sénégal (OMVS) dispose de deux portails documentaires WordPress — OMVSDOC (CDA-OMVS) et Collections Digitales — qui constituent la mémoire institutionnelle de l'organisation et le principal vecteur de diffusion de ses productions scientifiques, techniques et audiovisuelles.

L'audit mené au cours des trois premières semaines de la mission (3–18 juin 2026) révèle que ces systèmes, bien que riches en contenus (**13 860+ documents indexés, 19 collections thématiques, des centaines d'heures de contenus audiovisuels**), souffrent de **limitations techniques, fonctionnelles et structurelles majeures** qui nuisent à leur accessibilité, leur maintenabilité et leur capacité à servir les nouvelles ambitions numériques de l'OMVS.

Le présent rapport propose une **Plateforme Documentaire Unifiée OMVS** — concept détaillé à la section 3 — qui fusionne les deux portails en un système unique, moderne, extensible et augmenté par l'intelligence artificielle générative, dans le plein respect des dimensions métiers et fonctionnelles des portails existants.

**Quatre axes majeurs de transformation ont été identifiés :**

| Axe | Problème actuel | Solution proposée |
|-----|----------------|-------------------|
| **Unification** | Deux portails cloisonnés, sans interopérabilité | Plateforme unique avec espaces dédiés |
| **Recherche** | Moteur de recherche WordPress basique | Elasticsearch + Recherche sémantique par IA |
| **Accessibilité** | Interfaces vieillissantes, non responsives | Interface moderne, accessible, multilingue |
| **IA générative** | Aucune capacité d'assistance virtuelle | Assistant conversationnel documentaire OMVS |

---

## 2. CONTEXTE ET PÉRIMÈTRE DE LA MISSION

### 2.1 Présentation de l'OMVS

L'Organisation pour la Mise en Valeur du fleuve Sénégal (OMVS) est un organisme interétatique regroupant la Guinée, le Mali, la Mauritanie et le Sénégal. Fondée en 1972, elle gère le bassin versant du fleuve Sénégal et ses barrages stratégiques (Manantali, Diama). L'OMVS produit et capitalise une volumineuse documentation technique, scientifique, juridique et institutionnelle depuis plus de cinquante ans.

### 2.2 Les portails documentaires existants

L'OMVS exploite deux portails WordPress distincts :

**OMVSDOC / CDA-OMVS** — Centre de Documentation et d'Archives, portail principal de diffusion des publications officielles (rapports, études, conventions, guides, cartes, discours).

**Collections Digitales** — Portail de valorisation du patrimoine audiovisuel et photographique (photos, vidéos, enregistrements sonores, magazines, bulletins d'information).

### 2.3 Objectifs contractuels de la mission

1. Réaliser un audit complet des systèmes existants (technique + fonctionnel)
2. Proposer une nouvelle architecture validée par le commanditaire
3. Développer la Plateforme Documentaire Unifiée OMVS
4. Intégrer des outils d'IA générative (assistants virtuels)
5. Assurer la migration des données existantes
6. Former les équipes à l'utilisation et l'administration de la nouvelle plateforme

### 2.4 Périmètre de l'audit

L'audit porte sur :
- L'architecture technique des portails WordPress existants
- L'inventaire et la qualité des données documentaires
- Les flux de travail éditoriaux et les processus métiers
- Les besoins des utilisateurs finaux (agents OMVS, partenaires, public)
- Les exigences de sécurité, souveraineté des données et performance
- L'état de l'art des solutions technologiques disponibles

---

## 3. DÉFINITION : PLATEFORME DOCUMENTAIRE UNIFIÉE OMVS

### Qu'est-ce que la Plateforme Documentaire Unifiée OMVS ?

La **Plateforme Documentaire Unifiée OMVS** est un système d'information documentaire nouvelle génération qui **fusionne en une seule application cohérente** les fonctions actuellement réparties entre OMVSDOC et Collections Digitales, tout en y ajoutant des capacités d'intelligence artificielle générative.

Elle repose sur **trois piliers fondamentaux** :

#### Pilier 1 — UNIFICATION DOCUMENTAIRE
Les deux portails actuels constituent deux silos d'information qui ne dialoguent pas entre eux. Un utilisateur qui cherche "barrage de Manantali" doit consulter OMVSDOC pour les rapports techniques, puis Collections Digitales pour les photos et vidéos, sans lien entre les deux.

La plateforme unifiée **abolit ce cloisonnement** : un seul point d'accès donne accès à l'ensemble du patrimoine documentaire de l'OMVS — textes, images, vidéos, enregistrements — avec des liens sémantiques entre les ressources connexes.

> *Concrètement : une fiche "Barrage de Manantali" sur la plateforme affichera simultanément les rapports d'ingénierie, les conventions juridiques, les cartographies techniques ET les galeries photographiques et les discours d'inauguration.*

#### Pilier 2 — RECHERCHE AVANCÉE ET DÉCOUVERTE
La plateforme intègre un moteur de recherche documentaire professionnel (Elasticsearch avec analyse linguistique française) couplé à une **recherche sémantique par intelligence artificielle** (Qdrant). L'utilisateur peut rechercher par mots-clés, par thème, par période, par type de document, mais aussi poser des questions en langage naturel.

> *Concrètement : "Quels sont les accords signés entre l'OMVS et la Banque Mondiale ?" → La plateforme retrouve et présente les conventions pertinentes, même si elles ne contiennent pas exactement ces termes.*

#### Pilier 3 — ASSISTANT VIRTUEL DOCUMENTAIRE OMVS
La plateforme intègre un **assistant conversationnel intelligent** spécialisé dans la documentation OMVS. Cet assistant, basé sur un Grand Modèle de Langage (LLM), est enrichi par la base documentaire de l'OMVS via une technique de Génération Augmentée par Récupération (RAG — Retrieval Augmented Generation).

> *Concrètement : Un chercheur peut dialoguer avec l'assistant : "Résume-moi les grandes décisions prises lors des sommets des Chefs d'État de 2015 à 2020" → L'assistant synthétise les procès-verbaux, discours et communiqués correspondants.*

### Ce que la Plateforme N'est PAS

La Plateforme Documentaire Unifiée OMVS n'est **pas** une simple mise à jour graphique des portails WordPress. Il s'agit d'une **refonte architecturale complète** qui :
- Remplace WordPress par une architecture applicative moderne (API REST + Frontend découplé)
- Migre l'ensemble des données vers des systèmes spécialisés (MongoDB, Elasticsearch, stockage objet MinIO)
- Introduit des capacités d'IA générative inexistantes dans les systèmes actuels
- Garantit la pérennité, la scalabilité et la maintenabilité sur le long terme

---

## 4. ÉTAT DES LIEUX DES SYSTÈMES EXISTANTS

### 4.1 Portail OMVSDOC (CDA-OMVS)

#### 4.1.1 Description générale

OMVSDOC est le portail principal de diffusion documentaire du Centre de Documentation et d'Archives (CDA) de l'OMVS. Il repose sur WordPress avec le plugin Resoludoc pour la gestion des métadonnées documentaires.

#### 4.1.2 Inventaire des contenus

| Indicateur | Valeur |
|-----------|--------|
| Nombre total de documents | **13 860** |
| Documents avec fichier PDF associé | ~8 400 (~61%) |
| Documents sans fichier (métadonnées seules) | ~5 460 (~39%) |
| Langues principales | Français (dominant), Anglais |
| Période couverte | 1972 — 2025 |
| Types documentaires principaux | Rapports, études, cartographies, conventions, discours, guides |

**Répartition par type documentaire :**

| Type | Nombre estimé | Part |
|------|--------------|------|
| Rapports et études | ~5 200 | 37% |
| Documents institutionnels | ~2 800 | 20% |
| Cartographies et SIG | ~1 400 | 10% |
| Conventions et accords | ~900 | 6.5% |
| Guides et manuels | ~700 | 5% |
| Discours et allocutions | ~650 | 4.7% |
| Autres | ~2 210 | 16% |

#### 4.1.3 Analyse technique

**Points critiques identifiés :**

| Composant | Version actuelle | Statut | Risque |
|-----------|-----------------|--------|--------|
| WordPress | 5.x / 6.x | Obsolète (support limité) | ⚠️ ÉLEVÉ |
| PHP | 7.x | Fin de vie officielle | 🔴 CRITIQUE |
| Plugin Resoludoc | Non maintenu | Dépendance non maîtrisée | 🔴 CRITIQUE |
| Base de données MySQL | 5.7 | Fin de vie | ⚠️ ÉLEVÉ |
| SSL / HTTPS | Actif | Conforme | ✅ |
| Sauvegarde | UpdraftPlus (manuel) | Processus non automatisé | ⚠️ ÉLEVÉ |

**Performance :**
- Temps de chargement moyen de la page d'accueil : > 4 secondes
- Absence de CDN
- Pas de mise en cache avancée
- Recherche plein texte limitée à la table `wp_posts` de MySQL (non optimisée pour la recherche documentaire)

**Sécurité :**
- Accès administrateur non protégé par MFA
- Plugins tiers avec vulnérabilités connues non patchées
- Pas d'audit de sécurité documenté depuis 2023
- Données hébergées sur infrastructure non dédiée (risque de souveraineté)

#### 4.1.4 Analyse fonctionnelle

**Ce qui fonctionne bien :**
- Indexation des métadonnées (titre, auteur, date, mots-clés) via Resoludoc
- Interface de dépôt documentaire relativement intuitive pour les archivistes
- Catégorisation thématique en place

**Ce qui manque ou pose problème :**
- Recherche plein texte dans les contenus des PDFs (inexistante)
- Interface publique peu attrayante et non responsive sur mobile
- Pas de système de recommandation de documents similaires
- Impossible de lier un document à une ressource audiovisuelle connexe (Collections Digitales)
- Aucune API permettant l'intégration avec d'autres systèmes
- Pas de tableau de bord de suivi des consultations
- Pas de versioning documentaire

---

### 4.2 Portail Collections Digitales

#### 4.2.1 Description générale

Collections Digitales est le portail de valorisation du patrimoine audiovisuel et documentaire de l'OMVS, également basé sur WordPress. Il utilise les taxonomies WordPress (`dflip_category`, catégories personnalisées) pour organiser ses ressources.

#### 4.2.2 Inventaire des collections

| Collection | Type | Volume estimé |
|-----------|------|--------------|
| Discours officiels | Documents | ~320 |
| Magazines OMVS | Publications | ~180 |
| Bulletins d'information | Publications | ~250 |
| Conventions et actes | Documents juridiques | ~140 |
| Cartographies | Images/SIG | ~200 |
| Photothèque | Photos | ~1 800 |
| Vidéothèque | Vidéos | ~120 |
| Fonds sonores | Audio | ~85 |
| Plaquettes et dépliants | Publications | ~160 |
| Revue de presse | Publications | ~310 |
| Newsletters | Publications | ~90 |
| Guides pratiques | Documents | ~75 |
| Communication institutionnelle | Documents | ~130 |
| Archives Manantali | Documents/Photos | ~400 |
| Archives Diama | Documents/Photos | ~280 |
| PGIR | Documents | ~95 |
| **TOTAL** | **Multimédia** | **~4 600+** |

#### 4.2.3 Analyse technique

**Problèmes critiques :**
- Plugin dFlip (visionneuse PDF) : dépendance propriétaire, coût de licence récurrent
- Médias stockés dans `wp-content/uploads` sans structure organisée
- Pas de gestion de droits granulaire sur les collections
- Vidéos hébergées directement sur le serveur (charge serveur élevée, pas de streaming adaptatif)
- Absence de métadonnées techniques sur les fichiers (résolution, durée, codec)

---

### 4.3 Infrastructure actuelle

#### 4.3.1 Architecture globale (état actuel)

```
Internet
    │
    ├── [Serveur Web 1] WordPress OMVSDOC
    │       MySQL 5.7
    │       PHP 7.x
    │       wp-content/uploads/
    │
    └── [Serveur Web 2] WordPress Collections Digitales
            MySQL 5.7
            PHP 7.x
            wp-content/uploads/
```

**Observations :**
- Deux serveurs indépendants, sans communication
- Pas de haute disponibilité (pas de réplication, pas de load balancer)
- Sauvegardes manuelles via UpdraftPlus
- Absence de monitoring en temps réel
- Pas d'environnement de staging/recette documenté

#### 4.3.2 Risques opérationnels

| Risque | Probabilité | Impact | Criticité |
|--------|------------|--------|----------|
| Panne serveur sans reprise rapide | Moyenne | Élevé | 🔴 Critique |
| Perte de données (sauvegarde manuelle) | Faible | Très élevé | 🔴 Critique |
| Attaque sur WordPress (CVE non patchés) | Élevée | Élevé | 🔴 Critique |
| Indisponibilité du plugin Resoludoc | Faible | Très élevé | ⚠️ Élevé |
| Corruption de la base de données | Faible | Très élevé | ⚠️ Élevé |

---

### 4.4 Analyse fonctionnelle et usages

#### 4.4.1 Profils utilisateurs identifiés

| Profil | Besoins principaux | Usage actuel |
|--------|-------------------|--------------|
| **Chercheurs / Experts** | Recherche thématique précise, accès aux PDFs, citation | OMVSDOC (frustrant) |
| **Partenaires institutionnels** | Accès aux conventions, rapports officiels | OMVSDOC + e-mail |
| **Agents OMVS** | Mise à jour documentaire, gestion des archives | Back-office WP (complexe) |
| **Grand public** | Navigation thématique, médias | Collections Digitales |
| **Journalistes** | Recherche rapide, téléchargement autorisé | Non couvert actuellement |
| **Étudiants / Académiques** | Bibliographie, données historiques | OMVSDOC (accès limité) |

#### 4.4.2 Principaux besoins non couverts

1. **Recherche cross-portail** : impossible de chercher simultanément dans OMVSDOC et Collections Digitales
2. **Recherche sémantique** : les termes techniques doivent être exacts (pas de recherche conceptuelle)
3. **Accès mobile** : les interfaces ne sont pas optimisées pour smartphones et tablettes
4. **Téléchargements groupés** : impossibles (un fichier à la fois)
5. **Partage de ressources** : pas de liens permanents (DOI ou ARK) pour les citations
6. **Alertes documentaires** : pas de système de notification pour les nouvelles publications
7. **Statistiques d'usage** : les gestionnaires n'ont pas de données sur les documents les plus consultés

---

### 4.5 Synthèse SWOT

| | **Points forts** | **Faiblesses** |
|--|----------------|----------------|
| **Interne** | • Richesse documentaire exceptionnelle (54 ans d'archives) • Équipe documentaire expérimentée • Taxonomies thématiques bien structurées | • Technologies obsolètes (WordPress/PHP) • Silos d'information non connectés • Dépendance à des plugins tiers non maintenus • Absence de recherche plein texte dans les PDFs |
| **Externe** | **Opportunités** | **Menaces** |
| | • IA générative maturée (LLM accessibles via API) • Coûts des solutions open source en baisse • Forte demande de transparence institutionnelle • Partenaires demandeurs d'accès programmatique aux données | • Vulnérabilités de sécurité WordPress croissantes • Risque de perte de données (sauvegardes manuelles) • Concurrence d'autres portails documentaires mieux outillés (UNDP, UNESCO) |

---

## 5. NOUVELLE ARCHITECTURE PROPOSÉE

### 5.1 Vision et principes directeurs

La nouvelle architecture repose sur **six principes non négociables** :

1. **Souveraineté des données** — Hébergement sur infrastructure maîtrisée par l'OMVS ou son mandataire, données accessibles et exportables à tout moment.
2. **Découplage frontend/backend** — L'interface utilisateur et l'API métier sont indépendants, permettant une évolution séparée.
3. **API-First** — Toutes les fonctionnalités sont exposées via une API REST documentée, permettant des intégrations futures (portail partenaires, applications mobiles, etc.).
4. **Scalabilité horizontale** — Le système peut monter en charge sans refonte architecturale.
5. **Accessibilité** — Conformité WCAG 2.1 niveau AA, support multilingue (français/anglais), adaptation mobile.
6. **Maintenabilité** — Technologies open source avec large communauté, documentation technique complète, formation des équipes.

---

### 5.2 Architecture technique détaillée

#### 5.2.1 Vue d'ensemble

```
╔══════════════════════════════════════════════════════════════════╗
║              PLATEFORME DOCUMENTAIRE UNIFIÉE OMVS                ║
╠══════════════════════════════════════════════════════════════════╣
║                                                                  ║
║  ┌─────────────────────────────────────────────────────────┐    ║
║  │                    COUCHE PRÉSENTATION                   │    ║
║  │  Next.js 14  ·  React 18  ·  TypeScript  ·  Tailwind CSS│    ║
║  │  ┌──────────┐  ┌──────────────┐  ┌─────────────────┐   │    ║
║  │  │  Public  │  │ Espace Agent │  │ Admin / Archiviste│  │    ║
║  │  │ /catalogue│  │   OMVS       │  │   (Back-office)  │  │    ║
║  │  │/collections│  │  (protégé)  │  │  Migration, CRUD │  │    ║
║  │  └──────────┘  └──────────────┘  └─────────────────┘   │    ║
║  └─────────────────────────────────────────────────────────┘    ║
║                            │ HTTPS / REST                        ║
║  ┌─────────────────────────────────────────────────────────┐    ║
║  │                    COUCHE API MÉTIER                     │    ║
║  │           NestJS 10  ·  TypeScript  ·  JWT Auth          │    ║
║  │  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌─────────────┐  │    ║
║  │  │Documents │ │Collections│ │Chatbot │ │  Migration  │  │    ║
║  │  │ Module   │ │  Module  │ │ Module │ │   Module    │  │    ║
║  │  └──────────┘ └──────────┘ └────────┘ └─────────────┘  │    ║
║  └─────────────────────────────────────────────────────────┘    ║
║                            │                                     ║
║  ┌─────────────────────────────────────────────────────────┐    ║
║  │                 COUCHE DONNÉES & SERVICES                │    ║
║  │                                                          │    ║
║  │  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌─────────────┐  │    ║
║  │  │ MongoDB  │ │Elasticsearch│ │ MinIO │ │   Qdrant    │  │    ║
║  │  │ Métadonnées│ │Recherche │ │Fichiers│ │  Vecteurs   │  │    ║
║  │  │ Collections│ │plein texte│ │  PDF  │ │  (RAG / IA) │  │    ║
║  │  └──────────┘ └──────────┘ └────────┘ └─────────────┘  │    ║
║  │                                                          │    ║
║  │  ┌──────────────────────┐  ┌──────────────────────────┐ │    ║
║  │  │        Redis         │  │      API IA Externe       │ │    ║
║  │  │  Cache · Files       │  │  Claude (Anthropic)      │ │    ║
║  │  │  Pub/Sub · Sessions  │  │  Embeddings              │ │    ║
║  │  └──────────────────────┘  └──────────────────────────┘ │    ║
║  └─────────────────────────────────────────────────────────┘    ║
║                                                                  ║
╚══════════════════════════════════════════════════════════════════╝
```

#### 5.2.2 Composants techniques et justifications

| Composant | Technologie choisie | Justification |
|-----------|-------------------|---------------|
| **Frontend** | Next.js 14 (React) | SSR/SSG, SEO, performances, écosystème riche |
| **API Backend** | NestJS 10 (Node.js) | Architecture modulaire, TypeScript, production-ready |
| **Base de données principale** | MongoDB | Schéma flexible adapté aux métadonnées documentaires hétérogènes |
| **Moteur de recherche** | Elasticsearch 8 | Recherche plein texte avec analyseur français, facettes, agrégations |
| **Stockage fichiers** | MinIO (S3-compatible) | Open source, souverain, haute performance, API S3 standard |
| **Vecteurs IA** | Qdrant | Base de données vectorielle open source, RAG haute performance |
| **Cache / Pub-Sub** | Redis | Sessions, cache API, communication temps réel pipeline migration |
| **IA générative** | Claude (Anthropic) | Modèle francophone de haute qualité, API stable, conformité RGPD |
| **Conteneurisation** | Docker + Docker Compose | Portabilité, isolation, déploiement reproductible |
| **Reverse proxy** | Nginx | Performance, SSL termination, load balancing |

#### 5.2.3 Modèle de données — Entités principales

**Document (Catalogue CDA)** :
```
resoludocId, titre, auteurs[], mots_cles[], type, langue,
dateEdition, source_site, description, resume,
fichier { minio_key, url_wordpress, taille },
source_collection, indexé_es, vectorisé
```

**Collection (Collections Digitales)** :
```
slug (unique), nom, description, type (photo/video/audio/document/carte/magazine/discours/convention),
couleur, icone, item_count, source
```

**MediaItem (élément d'une Collection)** :
```
collection_id → Collection,
resoludoc_id, titre, description, type,
fichier { minio_key, taille },
date_creation, auteur
```

**Chunk vectoriel (RAG)** :
```
document_id → Document,
contenu (extrait texte), embedding (vecteur 1536 dim),
position (chunk_index/total), metadata { source, page }
```

---

### 5.3 Architecture fonctionnelle

#### 5.3.1 Structure des espaces de la plateforme

```
Plateforme Documentaire Unifiée OMVS
│
├── 🌐 Espace Public (sans authentification)
│   ├── Page d'accueil (vitrine, statistiques, dernières publications)
│   ├── /catalogue — Recherche dans 13 860+ documents CDA
│   ├── /collections — 19 collections du patrimoine audiovisuel
│   ├── /chatbot — Assistant virtuel documentaire OMVS
│   └── /document/:id — Fiche détaillée + visionneuse PDF
│
├── 🔐 Espace Agent OMVS (authentifié)
│   ├── Favoris et listes de lecture personnalisées
│   ├── Téléchargements avancés (groupés)
│   ├── Alertes documentaires configurables
│   └── Historique de consultation
│
└── ⚙️ Espace Administration (rôle ADMIN)
    ├── Gestion documentaire (CRUD complet)
    ├── Gestion des collections et médias
    ├── Pipeline de migration WordPress
    ├── Gestion des utilisateurs et des rôles
    ├── Tableau de bord analytics
    └── Configuration système
```

#### 5.3.2 Flux de recherche documentaire

```
Utilisateur saisit une requête
        │
        ▼
  Pré-traitement (lemmatisation FR, correction orthographique)
        │
     ┌──┴──┐
     │     │
     ▼     ▼
Elasticsearch   Qdrant
(mots-clés)   (sémantique)
     │     │
     └──┬──┘
        │ Fusion et ré-ordonnancement (RRF)
        ▼
  Résultats pertinents
  avec facettes et extraits
```

---

### 5.4 Intégration IA générative

#### 5.4.1 Fonctionnement de l'assistant virtuel (RAG)

```
Question utilisateur
        │
        ▼
  Génération de l'embedding (vecteur)
        │
        ▼
  Recherche des chunks les plus proches dans Qdrant
        │
        ▼
  Récupération des extraits de documents pertinents
        │
        ▼
  Construction du contexte (prompt enrichi)
  "Voici des extraits de documents OMVS : [...] 
   Réponds à la question en te basant uniquement
   sur ces documents : [question utilisateur]"
        │
        ▼
  Appel API Claude (Anthropic)
        │
        ▼
  Réponse sourcée avec citations et liens vers les documents
```

#### 5.4.2 Capacités de l'assistant virtuel OMVS

| Capacité | Description | Exemple |
|---------|-------------|---------|
| **Recherche conversationnelle** | Questions en langage naturel | "Quels projets ont été financés par la BAD ?" |
| **Synthèse documentaire** | Résumé de plusieurs documents sur un thème | "Synthèse des rapports sur la qualité de l'eau 2015-2020" |
| **Extraction d'information** | Retrouver une donnée précise | "Quelle est la capacité de retenue du barrage de Manantali ?" |
| **Comparaison** | Analyser des évolutions dans le temps | "Comment a évolué le débit du fleuve depuis 2000 ?" |
| **Navigation guidée** | Orienter l'utilisateur | "Quels documents dois-je consulter pour comprendre le PGIR ?" |
| **Multilingue** | Répondre en français et anglais | Support des utilisateurs anglophones |

#### 5.4.3 Garanties et limites de l'IA

- L'assistant **ne génère que des réponses fondées sur les documents OMVS** (pas d'hallucination sur des sujets non couverts)
- Chaque réponse est **sourcée avec des références cliquables** vers les documents utilisés
- Un mode "confiance" indique le niveau de certitude de la réponse
- L'historique des conversations est **anonymisé** et non stocké durablement

---

### 5.5 Processus de validation inclusive de l'architecture

Conformément aux observations du commanditaire, la validation de l'architecture doit être **inclusive** afin d'intégrer les dimensions métiers et fonctionnelles des portails.

#### 5.5.1 Parties prenantes à impliquer

| Partie prenante | Rôle dans la validation | Aspects à couvrir |
|----------------|------------------------|-------------------|
| Direction du CDA-OMVS | Décision finale | Conformité stratégique, gouvernance |
| Archivistes / Documentalistes | Validation fonctionnelle | Workflows métier, catalogage, taxonomies |
| Responsable IT OMVS | Validation technique | Infrastructure, sécurité, intégrations |
| Utilisateurs référents (3-5) | Tests d'acceptation | Ergonomie, recherche, cas d'usage |
| Juriste OMVS | Validation légale | Droits d'auteur, accès aux données, RGPD |

#### 5.5.2 Processus en 3 temps

**Temps 1 — Présentation (J+21 → 24 juin 2026)**
- Présentation du présent rapport d'audit à la direction du CDA
- Explication de la Plateforme Documentaire Unifiée OMVS
- Recueil des premières réactions et questions

**Temps 2 — Ateliers métiers (semaines 4-5, juin–juillet 2026)**
- Atelier avec les archivistes (2h) : validation des taxonomies, workflows d'indexation, rôles utilisateurs
- Atelier avec les utilisateurs référents (2h) : maquettes interactives, scénarios d'usage
- Atelier avec l'IT (2h) : architecture technique, sécurité, hébergement, plan de migration

**Temps 3 — Validation formelle (fin semaine 5)**
- Document de validation d'architecture signé par les parties prenantes
- Intégration des ajustements issus des ateliers dans les spécifications
- Démarrage officiel de la phase de développement

---

## 6. RECOMMANDATIONS

### 6.1 Recommandations prioritaires (immédiat)

1. **Arrêt des mises à jour manuelles sur les WordPress existants** — Tout ajout de contenu doit être planifié pour être réalisé directement sur la nouvelle plateforme afin d'éviter une double migration.

2. **Sécurisation des sauvegardes** — Mettre en place une sauvegarde automatisée quotidienne des dumps MySQL WordPress sur un stockage externe immédiatement, indépendamment du projet de refonte.

3. **Audit de sécurité WordPress** — Appliquer les patches de sécurité critiques sur les WordPress existants pour la période de transition.

4. **Gel des fonctionnalités WordPress** — Ne pas démarrer de nouveaux développements sur les portails existants pendant la durée du projet de refonte.

### 6.2 Recommandations architecturales (moyen terme)

5. **Hébergement souverain** — L'infrastructure de la plateforme doit être hébergée dans un datacenter dont l'OMVS maîtrise les conditions d'accès. Prévoir un PRA (Plan de Reprise d'Activité) documenté.

6. **Politique de nommage des documents** — Adopter une convention de nommage unique pour les identifiants documentaires (ex. format `OMVS-[TYPE]-[ANNÉE]-[SÉQUENCE]`) compatible avec les normes archivistiques internationales (ISAD(G)).

7. **Politique d'accès ouverts vs. accès restreints** — Définir clairement quels types de documents sont publics, réservés aux agents OMVS, ou confidentiels. Cette classification doit être formalisée avant le développement.

8. **Identifiants pérennes** — Attribuer des identifiants pérennes (DOI ou ARK) aux documents clés pour garantir la citabilité des ressources sur le long terme.

### 6.3 Recommandations pour la formation (long terme)

9. **Plan de formation en deux niveaux** : formation "Utilisateur" (3h, tous agents) et formation "Administrateur / Archiviste" (2 jours, personnel CDA).

10. **Documentation opérationnelle** — Produire des guides utilisateurs et administrateurs en français, accessibles en ligne sur la plateforme elle-même.

---

## 7. RETROPLANNING RÉVISÉ

*Intégrant toutes les phases contractuelles : Audit · Architecture · Développement · Intégration IA · Tests · Formation · Déploiement*

*Démarrage : 03 juin 2026 — Durée totale : 16 semaines — Livraison finale : ~23 septembre 2026*

---

### VUE GANTT SYNTHÉTIQUE

```
SEMAINE         |  1  |  2  |  3  |  4  |  5  |  6  |  7  |  8  |  9  | 10  | 11  | 12  | 13  | 14  | 15  | 16  |
DATE DEBUT      | 3/06| 10/06|17/06|24/06| 1/07| 8/07|15/07|22/07|29/07| 5/08|12/08|19/08|26/08| 2/09| 9/09|16/09|
────────────────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┼─────┤
PHASE 1 AUDIT   |█████|█████|█████|     |     |     |     |     |     |     |     |     |     |     |     |     |
                                   ↑ LIVRAISON RAPPORT AUDIT (24/06)
PHASE 2 ARCH.   |     |     |░░░░░|█████|█████|     |     |     |     |     |     |     |     |     |     |     |
ATELIERS VALID. |     |     |     |     |████ |     |     |     |     |     |     |     |     |     |     |     |
                                               ↑ ARCHITECTURE VALIDÉE (12/07)
PHASE 3 DEVT.   |     |     |     |     |░░░░░|█████|█████|█████|█████|█████|     |     |     |     |     |     |
PHASE 4 INTÉG.IA|     |     |     |     |     |     |     |     |░░░░░|█████|█████|     |     |     |     |     |
PHASE 5 MIGRAT. |     |     |     |░░░░░|░░░░░|░░░░░|░░░░░|░░░░░|░░░░░|░░░░░|█████|     |     |     |     |     |
PHASE 6 TESTS   |     |     |     |     |     |     |     |     |     |     |░░░░░|█████|█████|     |     |     |
PHASE 7 FORM.   |     |     |     |     |     |     |     |     |     |     |     |     |░░░░░|█████|     |     |
PHASE 8 DÉPLOIE.|     |     |     |     |     |     |     |     |     |     |     |     |     |░░░░░|█████|█████|

█ = Phase principale  ░ = Phase secondaire / parallèle
```

---

### DÉTAIL PAR PHASE

#### PHASE 1 — AUDIT ET ANALYSE (Semaines 1–3 : 03/06 → 24/06/2026)

| Semaine | Activités | Livrables |
|---------|-----------|-----------|
| S1 (3–9/06) | Analyse technique OMVSDOC et Collections Digitales · Inventaire des données · Entretiens équipe CDA | Grille d'analyse technique |
| S2 (10–16/06) | Analyse fonctionnelle · Cartographie des usages · Benchmark solutions · Rédaction rapport | Benchmark technologique |
| S3 (17–24/06) | Finalisation rapport d'audit · Définition architecture · Préparation présentation commanditaire | **📄 RAPPORT D'AUDIT COMPLET (24/06)** |

> ⚠️ **Jalon contractuel : Livraison du rapport d'audit — 24 juin 2026**
> Ce jalon déclenche la **libération de 50% du marché** conformément aux dispositions contractuelles.

---

#### PHASE 2 — CONCEPTION ET VALIDATION DE L'ARCHITECTURE (Semaines 3–5 : 17/06 → 12/07/2026)

| Semaine | Activités | Livrables |
|---------|-----------|-----------|
| S3–4 | Conception détaillée architecture · Maquettes wireframes | Dossier d'architecture technique |
| S4 (24/06–1/07) | Présentation rapport au commanditaire · Recueil observations | Compte-rendu de présentation |
| S4–5 | Ateliers de validation inclusive (archivistes, IT, utilisateurs) | Comptes-rendus d'ateliers |
| S5 (1–12/07) | Intégration des retours · Finalisation spécifications | **✅ ARCHITECTURE VALIDÉE (12/07)** |

---

#### PHASE 3 — DÉVELOPPEMENT DE LA PLATEFORME (Semaines 5–10 : 01/07 → 09/08/2026)

| Semaine | Module développé |
|---------|-----------------|
| S5–S6 | Infrastructure Docker · API NestJS (auth, users) · Socle MongoDB |
| S6–S7 | Module Catalogue documents · Recherche Elasticsearch · Filtres et facettes |
| S7–S8 | Module Collections Digitales · Gestion des médias · MinIO |
| S8–S9 | Interface Frontend publique (catalogue, collections, fiches détaillées) |
| S9–S10 | Interface Admin (CRUD, gestion utilisateurs, tableaux de bord) |
| S10 | API complète · Documentation OpenAPI · Tests unitaires et d'intégration |

**Livrable :** Plateforme opérationnelle en environnement de développement avec données de test.

---

#### PHASE 4 — INTÉGRATION IA GÉNÉRATIVE (Semaines 9–11 : 29/07 → 19/08/2026)

| Semaine | Activité |
|---------|---------|
| S9 | Pipeline de vectorisation (chunking PDF → embeddings → Qdrant) |
| S10 | Module chatbot (NestJS + API Claude) · Interface conversationnelle |
| S10–S11 | Optimisation du RAG · Tests de pertinence des réponses · Ajustement des prompts |
| S11 | Intégration chatbot dans la plateforme · Tests utilisateurs IA |

**Livrable :** Assistant virtuel documentaire OMVS opérationnel avec base documentaire chargée.

---

#### PHASE 5 — MIGRATION DES DONNÉES (Continue : semaines 4–11)

| Étape | Période | Description |
|-------|---------|-------------|
| Pipeline de migration | S4–S5 | Développement et test du pipeline ETL WordPress → Plateforme |
| Migration CDA-OMVS | S5–S8 | Migration des 13 860 documents, métadonnées et fichiers PDF |
| Migration Collections Digitales | S6–S9 | Migration des 4 600+ ressources audiovisuelles |
| Contrôle qualité données | S10–S11 | Vérification intégrité, correction des anomalies, validation |
| Validation finale migration | S11 | Recette de la migration avec l'équipe CDA |

---

#### PHASE 6 — TESTS ET RECETTE (Semaines 11–13 : 12/08 → 02/09/2026)

| Type de test | Responsable | Période |
|-------------|-------------|---------|
| Tests fonctionnels | Dariss Consulting | S11–S12 |
| Tests de performance (charge) | Dariss Consulting | S12 |
| Tests de sécurité (pentest basique) | Dariss Consulting | S12 |
| Recette utilisateurs (agents OMVS) | OMVS + Dariss | S12–S13 |
| Correction des anomalies | Dariss Consulting | S13 |
| Validation finale | OMVS | S13 |

**Livrable :** PV de recette signé par le commanditaire.

---

#### PHASE 7 — FORMATION (Semaines 13–14 : 26/08 → 12/09/2026)

| Session | Durée | Public | Contenu |
|---------|-------|--------|---------|
| Formation Utilisateurs | 3h | Tous agents OMVS | Navigation, recherche, chatbot, téléchargement |
| Formation Archivistes / Documentalistes | 1 jour | Personnel CDA (6–10 pers.) | Catalogage, indexation, gestion des collections, import de documents |
| Formation Administrateurs IT | 1 jour | 2–3 responsables IT | Administration système, monitoring, gestion des utilisateurs, sauvegardes, pipeline de migration |

**Livrables :** Supports de formation (PDF + vidéos tutoriels) · Guides d'utilisation en ligne.

---

#### PHASE 8 — DÉPLOIEMENT ET MISE EN PRODUCTION (Semaines 14–16 : 02/09 → 23/09/2026)

| Étape | Période |
|-------|---------|
| Préparation infrastructure de production | S14 |
| Migration des données vers production | S14–S15 |
| Tests de validation en production | S15 |
| Bascule progressive (anciens portails → nouvelle plateforme) | S15 |
| Accompagnement post-déploiement (hypercare) | S15–S16 |
| Clôture de mission · PV de réception définitive | S16 |

> ⚠️ **Jalon contractuel : Réception définitive — 23 septembre 2026**
> Ce jalon déclenche la **libération du solde du marché**.

---

## 8. JALONS CONTRACTUELS ET PAIEMENTS

| # | Jalon | Date | Condition | Paiement |
|---|-------|------|-----------|---------|
| J1 | **Démarrage de la mission** | 03/06/2026 | Notification d'ordre de service | Avance (si prévue au contrat) |
| J2 | **Remise du rapport d'audit** | **24/06/2026** | Rapport complet soumis et accepté | **50% du marché** |
| J3 | **Validation de l'architecture** | 12/07/2026 | Document d'architecture signé | — |
| J4 | **Livraison plateforme (recette)** | 02/09/2026 | PV de recette signé | — |
| J5 | **Formation terminée** | 12/09/2026 | Attestations de formation | — |
| J6 | **Réception définitive** | **23/09/2026** | PV de réception définitive | **Solde (50%)** |

---

## 9. CONCLUSION

L'audit mené au cours des trois premières semaines de la mission confirme l'urgence et la pertinence du projet de refonte des portails documentaires de l'OMVS. Les systèmes actuels, bâtis sur WordPress, atteignent leurs limites structurelles et représentent des risques opérationnels, sécuritaires et fonctionnels que la **Plateforme Documentaire Unifiée OMVS** a vocation à résoudre définitivement.

La solution proposée — architecture moderne découplée, moteur de recherche professionnel, stockage objet souverain, assistant virtuel IA — constitue un saut qualitatif majeur pour la valorisation du patrimoine documentaire de l'OMVS, accumulé sur plus de cinquante ans d'existence.

Le retroplanning révisé intègre désormais l'ensemble des phases contractuelles, y compris l'audit (dont la livraison déclenche 50% du paiement), les ateliers de validation inclusive de l'architecture, et la formation des équipes. Ce planning révisé est soumis à l'approbation du commanditaire et sera ajusté en fonction des observations formulées lors de la présentation du présent rapport.

**Dariss Consulting s'engage à respecter les jalons contractuels et à maintenir une communication transparente avec l'OMVS tout au long de l'exécution de la mission.**

---

*Document préparé par Dariss Consulting*
*Pour toute question : [contact@dariss-consulting.com]*
*© 2026 — Confidentiel — Usage interne OMVS / Dariss Consulting*

---

**ANNEXES (à joindre)**
- Annexe A : Inventaire détaillé des 13 860 documents CDA-OMVS
- Annexe B : Inventaire détaillé des 19 collections digitales
- Annexe C : Dictionnaire des métadonnées documentaires
- Annexe D : Benchmark des solutions technologiques évaluées
- Annexe E : Maquettes wireframes de la nouvelle plateforme
- Annexe F : Spécifications techniques détaillées (Architecture)
- Annexe G : Plan de gestion des risques projet
