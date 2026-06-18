"""
Extraction minimale depuis une valeur PHP sérialisée (champ `_dflip_data` de
DFlip sur Collections Digitales) — pas besoin d'un désérialiseur PHP complet,
on cherche juste le chemin/URL du PDF source à l'intérieur de la chaîne.
"""
import re

_QUOTED_PDF_RE = re.compile(r's:\d+:"([^"]*\.pdf)"', re.IGNORECASE)
_URL_PDF_RE = re.compile(r'(https?://[^"\'\s\\]+\.pdf)', re.IGNORECASE)


def extract_pdf_path_from_dflip(serialized: str) -> str:
    """Retourne le chemin/URL du PDF trouvé dans la valeur sérialisée `_dflip_data`."""
    if not serialized:
        return ''
    m = _QUOTED_PDF_RE.search(serialized)
    if m:
        return m.group(1)
    m = _URL_PDF_RE.search(serialized)
    if m:
        return m.group(1)
    return ''
