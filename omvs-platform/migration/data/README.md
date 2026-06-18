# Dossier des dumps SQL WordPress (.gz)

Dépose ici les fichiers de backup envoyés par Seydou :

- `backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz`
- `backup_2026-06-16-1328_cda_409ef2f6052c-db.gz` (+ `-db2.gz`, `-db3.gz`... si le CDA en envoie d'autres — le backup actuel est **partiel**, voir `MIGRATION_NOTES.md`)

Puis renseigne les chemins dans `.env` (racine du projet) :

```
WP_COLLECTIONS_DUMP_PATH=/app/data/backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz
WP_CDA_DUMP_PATH=/app/data/backup_2026-06-16-1328_cda_409ef2f6052c-db.gz
```

> `/app` est le chemin du conteneur `migration` (le dossier `migration/` du repo
> est monté en volume sur `/app`), donc `migration/data/xxx.gz` en local =
> `/app/data/xxx.gz` côté conteneur.

Si plusieurs fichiers `-db2.gz`, `-db3.gz` arrivent pour le CDA, liste-les tous
séparés par des virgules dans `WP_CDA_DUMP_PATH` — le parseur fusionne
automatiquement les tables réparties sur plusieurs fichiers.

Ce dossier est ignoré par Git (`.gitignore`) : les dumps ne doivent jamais être commités.
