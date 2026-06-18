"""
Parsing des fiches CDA "legacy" (avant 2019) où les champs bibliographiques
sont saisis en HTML brut dans `post_content`, au lieu des champs structurés
Toolset/WPCF (`wpcf-*`) utilisés depuis.

Format typique :
    <div><div>Localisation:</div><div>CRD-OMVS</div></div>
    <div><div>Numéro accession:</div><div>12141</div></div>
"""
import re

_TAG_RE = re.compile(r'<[^>]+>')


def extract_html_field(html: str, label: str) -> str:
    """Extrait la valeur associée à un libellé `<div>Label:</div><div>Valeur</div>`."""
    if not html:
        return ''
    pattern = re.compile(
        r'<div>\s*<div>\s*' + re.escape(label) + r'\s*:?\s*</div>\s*<div>(.*?)</div>\s*</div>',
        re.IGNORECASE | re.DOTALL,
    )
    m = pattern.search(html)
    if not m:
        return ''
    value = _TAG_RE.sub(' ', m.group(1))
    return ' '.join(value.split()).strip()


def extract_pdf_url_from_html(html: str) -> str:
    """Récupère le premier lien `.pdf` présent dans le HTML legacy (bloc téléchargement)."""
    if not html:
        return ''
    m = re.search(r'href="([^"]+\.pdf)"', html, re.IGNORECASE)
    return m.group(1) if m else ''
