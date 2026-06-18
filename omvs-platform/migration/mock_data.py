"""
Génère des données fictives réalistes pour tester le pipeline sans base MySQL.
Simule les 2 bases WordPress : cda-omvs.org (Resoludoc) + collections-digitales-omvs.org
"""
import random
from datetime import datetime, timedelta

random.seed(42)

TYPES_RESOLUDOC = ['rapport', 'etude', 'convention', 'memoire', 'these', 'article', 'note_technique', 'plan']
TYPES_COLLECTIONS = ['discours', 'photo', 'video', 'audio', 'carte', 'magazine']

LANGUES = ['fr', 'fr', 'fr', 'en', 'fr']

SOURCE_COLLECTIONS = {
    'resoludoc': 'resoludoc',
    'discours': 'discours',
    'photos': 'photos',
    'videos': 'videos',
    'audio': 'audio',
    'cartes': 'cartes',
    'magazines': 'magazines',
    'conventions': 'conventions',
}

AUTEURS = [
    'Diallo, Mamadou', 'Kane, Fatou Bintou', 'Traoré, Ibrahim Kalil',
    'Sy, Aissatou', 'Dieng, Ousmane', 'Ba, Mariama Coumba',
    'Camara, Seydou', 'Ndiaye, Aminata', 'Coulibaly, Boubacar',
    'Bah, Kadiatou', 'Sow, Abdoulaye', 'Cissé, Mariam',
    'Keita, Lamine', 'Kouyaté, Fatoumata', 'Barry, Elhadj',
    'OMVS — Direction Générale', 'OMVS — CDA', 'OMVS — SOGED',
]

MOTS_CLES = [
    'fleuve Sénégal', 'hydrologie', 'irrigation', 'barrage', 'Manantali',
    'Diama', 'hydraulique', 'agriculture', 'environnement', 'développement durable',
    "gestion de l'eau", 'bassin versant', 'inondation', 'sécheresse',
    'pêche', 'navigation fluviale', 'hydroélectricité', 'énergie',
    'biodiversité', 'changement climatique', 'coopération régionale',
    'Sénégal', 'Mali', 'Mauritanie', 'Guinée', 'Saint-Louis', 'Kayes', 'Bakel',
    'OMVS', 'CDA', 'SOGED', 'SOGEM', 'ressources en eau', 'débit',
    'aménagement hydro-agricole', 'périmètre irrigué', 'delta du Sénégal',
]

TITRES_RESOLUDOC = [
    "Rapport hydrologique annuel {year} — Bassin du fleuve Sénégal",
    "Étude d'impact environnemental du Barrage de Manantali — {year}",
    "Convention de financement du Programme OMVS — {year}",
    "Mémoire de master : Gestion durable des ressources en eau {year}",
    "Rapport de mission d'inspection des ouvrages hydrauliques {year}",
    "Étude socio-économique des populations riveraines du fleuve Sénégal",
    "Plan directeur d'aménagement et de gestion des eaux — Horizon {year}",
    "Bulletin hydrologique mensuel — {month} {year}",
    "Rapport annuel d'activités OMVS {year}",
    "Étude de navigation fluviale — Tronçon Kayes–Saint-Louis {year}",
    "Monographie du Fleuve Sénégal — Édition {year}",
    "Rapport sur l'état de l'environnement dans le bassin {year}",
    "Étude de faisabilité — Aménagement hydroagricole rive gauche {year}",
    "Note technique sur la gestion des crues — {year}",
    "Rapport de suivi-évaluation des projets OMVS {year}",
    "Étude hydrologique du bassin supérieur — {year}",
    "Atlas cartographique du bassin du fleuve Sénégal {year}",
    "Rapport sur la qualité des eaux du fleuve Sénégal {year}",
    "Accord de coopération OMVS — {year}",
    "Évaluation environnementale stratégique du PGIRE {year}",
]

TITRES_COLLECTIONS = [
    "Discours du Haut-Commissaire lors du Sommet des Chefs d'État — {year}",
    "Allocution à la Conférence internationale de l'eau — {year}",
    "Photos de la cérémonie d'inauguration du Barrage de Manantali",
    "Vidéo documentaire : La vie au bord du fleuve Sénégal",
    "Interview du Directeur Général de l'OMVS — {year}",
    "Carte hydrographique du bassin versant — {year}",
    "Magazine OMVS Infos — Numéro {num} — {year}",
    "Galerie photos : Travaux d'irrigation dans la vallée du fleuve",
    "Enregistrement audio : Conférence sur l'eau et le développement {year}",
    "Convention de création de l'OMVS — {year}",
]

MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
          'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

RESUME_TEMPLATES = [
    "Ce document présente une analyse approfondie de la gestion des ressources en eau du bassin du fleuve Sénégal pour la période {year}. Il couvre les aspects hydrologiques, environnementaux et socio-économiques liés aux activités de l'OMVS et de ses États membres.",
    "Cette étude examine les impacts des aménagements hydrauliques sur les populations riveraines et les écosystèmes du fleuve Sénégal. Les résultats montrent l'importance d'une gestion concertée des ressources hydriques entre les quatre pays membres de l'OMVS.",
    "Le présent rapport fait le bilan des activités menées dans le cadre du Programme de Gestion Intégrée des Ressources en Eau (PGIRE) pour l'année {year}. Il présente les réalisations, les défis rencontrés et les perspectives pour les années à venir.",
    "Document de référence pour les professionnels de l'hydraulique, ce rapport technique présente les données hydrologiques collectées aux stations de mesure du bassin versant du fleuve Sénégal durant l'année {year}.",
]


def generate_mock_wp_posts(total: int = 100) -> list[dict]:
    """
    Simule les posts WordPress des 2 bases CDA + Collections Digitales.
    total : nombre total de documents à générer (ex. 100 pour les tests)
    """
    posts = []

    # ~70% Resoludoc, ~30% Collections
    n_resoludoc = int(total * 0.70)
    n_collections = total - n_resoludoc

    # ── Resoludoc (CDA) ──────────────────────────────────────────────────
    for i in range(n_resoludoc):
        year = random.randint(1972, 2024)
        month = random.choice(MONTHS)
        titre = random.choice(TITRES_RESOLUDOC).format(
            year=year, month=month, num=random.randint(1, 120)
        )
        wp_id = 1000 + i
        posts.append({
            'wp_post_id': wp_id,
            'wp_source': 'cda',
            'post_title': titre,
            'post_date': f"{year}-{random.randint(1,12):02d}-{random.randint(1,28):02d}",
            'post_status': 'publish',
            'post_type': 'document',
            'meta': {
                'doc_type': random.choice(TYPES_RESOLUDOC),
                'langue': random.choice(LANGUES),
                'auteurs': random.sample(AUTEURS, random.randint(1, 3)),
                'mots_cles': random.sample(MOTS_CLES, random.randint(3, 8)),
                'resume': random.choice(RESUME_TEMPLATES).format(year=year),
                'collection': 'resoludoc',
                'fichier_url': f"https://cda-omvs.org/wp-content/uploads/{year}/doc_{wp_id:05d}.pdf",
                'acces_chatbot': random.choices(
                    ['public', 'interne', 'exclu'], weights=[70, 25, 5]
                )[0],
            },
        })

    # ── Collections Digitales ─────────────────────────────────────────────
    collections_types = list(SOURCE_COLLECTIONS.keys())
    collections_types.remove('resoludoc')
    for i in range(n_collections):
        year = random.randint(1960, 2024)
        col = random.choice(collections_types)
        titre = random.choice(TITRES_COLLECTIONS).format(
            year=year, num=random.randint(1, 50)
        )
        wp_id = 5000 + i
        posts.append({
            'wp_post_id': wp_id,
            'wp_source': 'collections',
            'post_title': titre,
            'post_date': f"{year}-{random.randint(1,12):02d}-{random.randint(1,28):02d}",
            'post_status': 'publish',
            'post_type': 'media_item',
            'meta': {
                'doc_type': random.choice(TYPES_COLLECTIONS),
                'langue': random.choice(LANGUES),
                'auteurs': random.sample(AUTEURS, random.randint(1, 2)),
                'mots_cles': random.sample(MOTS_CLES, random.randint(2, 5)),
                'resume': f"Élément de la collection {col} de l'OMVS. Archives audiovisuelles et documentaires du patrimoine de l'Organisation pour la Mise en Valeur du fleuve Sénégal.",
                'collection': col,
                'fichier_url': f"https://collections-digitales-omvs.org/wp-content/uploads/{year}/media_{wp_id:05d}.pdf",
                'acces_chatbot': random.choices(
                    ['public', 'interne', 'exclu'], weights=[75, 20, 5]
                )[0],
            },
        })

    return posts
