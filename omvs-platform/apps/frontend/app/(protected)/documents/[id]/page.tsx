'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import {
  ArrowLeft, Download, Calendar, Globe, BookOpen, User,
  Tag, FileText, Loader2, AlertCircle, ExternalLink, Hash,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface DocumentDetail {
  _id: string;
  resoludocId: string;
  titre: string;
  resume?: string;
  dateEdition?: string;
  type?: string;
  collection?: string;
  source_collection?: string;
  langue?: string;
  auteurs?: string[];
  mots_cles?: string[];
  acces_chatbot?: string;
  fichier?: { minio_key?: string; url_wordpress?: string; format?: string; taille?: number; mime_type?: string };
  createdAt?: string;
}

interface SimilarDoc {
  _id: string;
  resoludocId: string;
  titre: string;
  type?: string;
  langue?: string;
  dateEdition?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
}

function langLabel(code?: string) {
  const map: Record<string, string> = { fr: 'Français', ar: 'Arabe', en: 'Anglais', wo: 'Wolof' };
  return map[code ?? ''] ?? code ?? '—';
}

function formatSize(bytes?: number) {
  if (!bytes) return null;
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DocumentPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [doc, setDoc]                   = useState<DocumentDetail | null>(null);
  const [similar, setSimilar]           = useState<SimilarDoc[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState('');
  const [downloading, setDownloading]   = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.get(`/documents/${id}`)
      .then(({ data }) => {
        setDoc(data);
        return api.get(`/search/similar/${data.resoludocId}`);
      })
      .then(({ data }) => setSimilar(data))
      .catch(err => setError(err.response?.data?.message || 'Document introuvable'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    if (!id) return;
    setDownloading(true);
    try {
      const { data } = await api.get(`/documents/${id}/download`);
      const a = document.createElement('a');
      a.href = data.url;
      a.download = data.filename || `${doc?.resoludocId}.pdf`;
      a.target = '_blank';
      a.click();
    } catch {
      alert('Téléchargement indisponible');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64 text-gray-400">
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="p-6">
        <div className="card p-10 text-center text-gray-500">
          <AlertCircle size={36} className="mx-auto mb-3 text-red-400" />
          <p className="font-medium">{error || 'Document introuvable'}</p>
          <button onClick={() => router.back()} className="btn-outline mt-4 inline-flex items-center gap-2 text-sm">
            <ArrowLeft size={14} />Retour
          </button>
        </div>
      </div>
    );
  }

  const fileFormat = doc.fichier?.format?.toUpperCase()
    ?? (doc.fichier?.mime_type?.includes('pdf') ? 'PDF' : null);
  const fileSize = formatSize(doc.fichier?.taille);

  return (
    <div className="max-w-7xl mx-auto w-full p-6 flex flex-col gap-5">

      {/* Retour */}
      <button
        onClick={() => router.back()}
        className="btn-outline inline-flex items-center gap-2 text-sm w-fit"
      >
        <ArrowLeft size={14} />
        Retour au catalogue
      </button>

      {/* ── Layout deux colonnes ─────────────────────────────────────────── */}
      <div className="flex gap-5 items-start">

        {/* ── Colonne principale ────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">

          {/* Titre + badges */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              {doc.type && (
                <span className="text-xs font-semibold bg-primary-light text-primary-600 px-2.5 py-1 rounded-full capitalize">
                  {doc.type}
                </span>
              )}
              {doc.acces_chatbot === 'exclu' && (
                <span className="text-xs font-semibold bg-red-50 text-red-600 px-2.5 py-1 rounded-full">
                  Confidentiel
                </span>
              )}
              {doc.acces_chatbot === 'interne' && (
                <span className="text-xs font-semibold bg-amber-50 text-amber-600 px-2.5 py-1 rounded-full">
                  Usage interne
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold text-gray-900 leading-snug">{doc.titre}</h1>
          </div>

          {/* Résumé */}
          {doc.resume && (
            <div className="card p-6">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Résumé</p>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{doc.resume}</p>
            </div>
          )}

          {/* Auteurs */}
          {doc.auteurs && doc.auteurs.length > 0 && (
            <div className="card p-6">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <User size={12} />Auteurs
              </p>
              <div className="flex flex-wrap gap-2">
                {doc.auteurs.map((a, i) => (
                  <span key={i} className="text-sm bg-gray-100 text-gray-700 px-3 py-1.5 rounded-full">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Mots-clés */}
          {doc.mots_cles && doc.mots_cles.length > 0 && (
            <div className="card p-6">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Tag size={12} />Mots-clés
              </p>
              <div className="flex flex-wrap gap-2">
                {doc.mots_cles.map((kw, i) => (
                  <a
                    key={i}
                    href={`/catalogue?q=${encodeURIComponent(kw)}`}
                    className="text-xs bg-accent-light text-accent px-2.5 py-1 rounded-full hover:bg-accent hover:text-white transition-colors"
                  >
                    {kw}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Sidebar droite ────────────────────────────────────────────── */}
        <aside className="w-64 shrink-0 flex flex-col gap-4">

          {/* Téléchargement */}
          {doc.fichier && (
            <div className="card p-5">
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3 disabled:opacity-60 mb-3"
              >
                {downloading
                  ? <><Loader2 size={15} className="animate-spin" />Préparation…</>
                  : <><Download size={15} />Télécharger</>
                }
              </button>
              {(fileFormat || fileSize) && (
                <p className="text-xs text-center text-gray-400">
                  {[fileFormat, fileSize].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
          )}

          {/* Fiche technique */}
          <div className="card p-5">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
              Informations
            </p>
            <div className="flex flex-col gap-3">
              <SidebarMeta icon={Calendar} label="Date de publication" value={formatDate(doc.dateEdition)} />
              <SidebarMeta icon={Globe}    label="Langue"              value={langLabel(doc.langue)} />
              <SidebarMeta icon={BookOpen} label="Collection"          value={doc.collection || '—'} />
              {doc.source_collection && doc.source_collection !== doc.collection && (
                <SidebarMeta icon={FileText} label="Source" value={doc.source_collection} />
              )}
              <SidebarMeta icon={Hash} label="Référence" value={doc.resoludocId} />
            </div>
          </div>

        </aside>
      </div>

      {/* ── Documents similaires ─────────────────────────────────────────── */}
      {similar.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Documents similaires</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {similar.map(s => (
              <a
                key={s._id}
                href={`/documents/${s._id}`}
                className="card p-4 hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start gap-2 mb-2">
                  <FileText size={14} className="text-gray-400 shrink-0 mt-0.5" />
                  <p className="text-sm font-medium text-gray-800 group-hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
                    {s.titre}
                  </p>
                </div>
                <div className="flex items-center gap-2 mt-auto">
                  {s.type && (
                    <span className="text-xs bg-primary-light text-primary-600 px-2 py-0.5 rounded-full capitalize">
                      {s.type}
                    </span>
                  )}
                  {s.dateEdition && (
                    <span className="text-xs text-gray-400">
                      {new Date(s.dateEdition).getFullYear()}
                    </span>
                  )}
                  <ExternalLink size={11} className="ml-auto text-gray-300 group-hover:text-primary-400" />
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}

// ── SidebarMeta ───────────────────────────────────────────────────────────────

function SidebarMeta({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400 flex items-center gap-1 mb-0.5">
        <Icon size={10} />{label}
      </p>
      <p className="text-sm font-medium text-gray-800 break-words">{value}</p>
    </div>
  );
}
