'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, API_BASE } from '@/lib/api';
import {
  ArrowLeft, X, ChevronLeft, ChevronRight, Play,
  Download, Loader2, FileText, Camera, Film, Music2,
  Map, BookOpen, Mic, Scroll, Folder,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface MediaItem {
  _id: string;
  titre: string;
  description?: string;
  categorie?: string;
  sous_categorie?: string;
  tags?: string[];
  type: string;
  date?: string;
  fichier?: { minio_key?: string; mime_type?: string; taille?: number; duree?: number };
}

interface CollectionDetail {
  _id: string;
  slug: string;
  nom: string;
  description?: string;
  icone?: string;
  couleur?: string;
  type?: string;
  has_cover?: boolean;
  categories?: { nom: string; slug: string; sous_categories: string[] }[];
}

interface PageData {
  collection: CollectionDetail;
  items: MediaItem[];
  total: number;
  page: number;
  pages: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TYPE_META: Record<string, { label: string; Icon: React.FC<any> }> = {
  photo:      { label: 'Photos',      Icon: Camera   },
  video:      { label: 'Vidéos',      Icon: Film     },
  audio:      { label: 'Audio',       Icon: Music2   },
  document:   { label: 'Documents',   Icon: FileText },
  carte:      { label: 'Cartes',      Icon: Map      },
  magazine:   { label: 'Magazines',   Icon: BookOpen },
  discours:   { label: 'Discours',    Icon: Mic      },
  convention: { label: 'Conventions', Icon: Scroll   },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDuration(s?: number) {
  if (!s) return null;
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function formatDate(iso?: string) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('fr-FR', { year: 'numeric', month: 'short' });
}

// ── Lightbox ──────────────────────────────────────────────────────────────────

function Lightbox({
  items, index, onClose, onPrev, onNext,
}: {
  items: MediaItem[]; index: number;
  onClose: () => void; onPrev: () => void; onNext: () => void;
}) {
  const item = items[index];

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape')      onClose();
      if (e.key === 'ArrowLeft')   onPrev();
      if (e.key === 'ArrowRight')  onNext();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose, onPrev, onNext]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center"
      onClick={onClose}
    >
      <button
        className="absolute top-4 right-4 text-white/70 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 z-10"
        onClick={onClose}
      >
        <X size={20} />
      </button>
      <span className="absolute top-4 left-1/2 -translate-x-1/2 text-white/60 text-sm">
        {index + 1} / {items.length}
      </span>

      {items.length > 1 && (
        <button
          className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20"
          onClick={e => { e.stopPropagation(); onPrev(); }}
        >
          <ChevronLeft size={24} />
        </button>
      )}

      <div className="max-w-5xl max-h-[85vh] mx-16 flex flex-col items-center gap-3" onClick={e => e.stopPropagation()}>
        <img
          src={`${API_BASE}/media/${item._id}/stream`}
          alt={item.titre}
          className="max-h-[78vh] max-w-full object-contain rounded shadow-2xl"
        />
        <div className="text-center">
          <p className="text-white font-medium">{item.titre}</p>
          {item.description && <p className="text-white/50 text-sm mt-0.5">{item.description}</p>}
        </div>
      </div>

      {items.length > 1 && (
        <button
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white p-3 rounded-full bg-white/10 hover:bg-white/20"
          onClick={e => { e.stopPropagation(); onNext(); }}
        >
          <ChevronRight size={24} />
        </button>
      )}
    </div>
  );
}

// ── Video modal ───────────────────────────────────────────────────────────────

function VideoModal({ item, onClose }: { item: MediaItem; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center" onClick={onClose}>
      <button className="absolute top-4 right-4 text-white/70 hover:text-white p-2 rounded-full bg-white/10" onClick={onClose}>
        <X size={20} />
      </button>
      <div className="w-full max-w-4xl px-4" onClick={e => e.stopPropagation()}>
        <p className="text-white font-semibold mb-3 text-center">{item.titre}</p>
        <video
          src={`${API_BASE}/media/${item._id}/stream`}
          controls
          autoPlay
          className="w-full rounded-xl shadow-2xl max-h-[75vh]"
        />
        {item.description && (
          <p className="text-white/60 text-sm text-center mt-3">{item.description}</p>
        )}
      </div>
    </div>
  );
}

// ── Audio player ──────────────────────────────────────────────────────────────

function AudioPlayer({ item, accent }: { item: MediaItem; accent: string }) {
  const [playing, setPlaying]   = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef                = useRef<HTMLAudioElement>(null);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    playing ? a.pause() : a.play().catch(() => {});
    setPlaying(!playing);
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current;
    if (!a || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    a.currentTime = ((e.clientX - rect.left) / rect.width) * duration;
  };

  return (
    <div className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all">
      <button
        onClick={toggle}
        className="w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity"
        style={{ backgroundColor: accent }}
      >
        {playing
          ? <span className="flex gap-0.5"><span className="w-1 h-3 bg-white rounded-sm" /><span className="w-1 h-3 bg-white rounded-sm" /></span>
          : <Play size={14} className="ml-0.5" />
        }
      </button>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">{item.titre}</p>
        {item.description && <p className="text-xs text-gray-400 truncate">{item.description}</p>}
        <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full cursor-pointer overflow-hidden" onClick={seek}>
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: duration ? `${(progress / duration) * 100}%` : '0%',
              backgroundColor: accent,
            }}
          />
        </div>
      </div>

      <div className="text-right shrink-0">
        {item.categorie && <p className="text-xs text-gray-400 mb-0.5">{item.categorie}</p>}
        <span className="text-xs text-gray-400">
          {duration > 0
            ? formatDuration(Math.floor(progress)) + ' / ' + formatDuration(Math.floor(duration))
            : formatDuration(item.fichier?.duree) || '—'}
        </span>
      </div>

      <audio
        ref={audioRef}
        src={`${API_BASE}/media/${item._id}/stream`}
        onTimeUpdate={() => setProgress(audioRef.current?.currentTime || 0)}
        onDurationChange={() => setDuration(audioRef.current?.duration || 0)}
        onEnded={() => setPlaying(false)}
        className="hidden"
      />
    </div>
  );
}

// ── Page principale ───────────────────────────────────────────────────────────

export default function CollectionSlugPage() {
  const { slug }  = useParams<{ slug: string }>();
  const router    = useRouter();

  const [data, setData]           = useState<PageData | null>(null);
  const [loading, setLoading]     = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');

  // Lightbox
  const [lbIndex, setLbIndex]     = useState<number | null>(null);
  // Video modal
  const [videoItem, setVideoItem] = useState<MediaItem | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.get(`/collections/${slug}`, { params: { limit: 200 } })
      .then(({ data: d }) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 text-center text-gray-500">
        <p className="font-medium">Collection introuvable</p>
        <button onClick={() => router.back()} className="btn-outline mt-4 inline-flex items-center gap-2 text-sm">
          <ArrowLeft size={14} />Retour
        </button>
      </div>
    );
  }

  const { collection, items, total } = data;
  const accent = collection.couleur || '#1a6b3a';
  const TypeIcon = TYPE_META[collection.type || '']?.Icon || Folder;

  // Filtres dynamiques depuis les items chargés
  const availableTypes = Array.from(new Set(items.map(i => i.type).filter(Boolean))) as string[];
  const availableCats  = Array.from(new Set(items.map(i => i.categorie).filter(Boolean))) as string[];

  // Application des filtres côté client
  const displayItems = items.filter(i => {
    if (typeFilter && i.type !== typeFilter) return false;
    if (catFilter  && i.categorie !== catFilter) return false;
    return true;
  });

  const photoItems = displayItems.filter(i => i.type === 'photo');
  const videoItems = displayItems.filter(i => i.type === 'video');
  const audioItems = displayItems.filter(i => i.type === 'audio');
  const docItems   = displayItems.filter(i => i.type === 'document' || i.type === 'carte');

  const showFilters = availableTypes.length > 1 || availableCats.length > 0;

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── BANNER pleine largeur ────────────────────────────────────────── */}
      <div
        className="relative flex flex-col justify-between overflow-hidden"
        style={{
          height: 'clamp(220px, 30vw, 340px)',
          backgroundImage: collection.has_cover
            ? `url(${API_BASE}/collections/${collection.slug}/cover)`
            : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundColor: accent,
        }}
      >
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />

        {/* Haut : bouton retour */}
        <div className="relative z-10 pt-5">
          <div className="max-w-7xl mx-auto w-full px-6">
            <button
              onClick={() => router.back()}
              className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm font-medium bg-black/20 hover:bg-black/35 backdrop-blur-sm px-3 py-1.5 rounded-lg transition-colors border border-white/10"
            >
              <ArrowLeft size={14} />Retour aux collections
            </button>
          </div>
        </div>

        {/* Bas : infos collection */}
        <div className="relative z-10 pb-7">
          <div className="max-w-7xl mx-auto w-full px-6">
            <div className="flex items-end gap-4 max-w-5xl">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg border border-white/20"
              style={{ backgroundColor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)' }}
            >
              <TypeIcon size={28} className="text-white" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight drop-shadow">
                {collection.nom}
              </h1>
              {collection.description && (
                <p className="text-white/75 text-sm mt-1 line-clamp-2 drop-shadow max-w-2xl">
                  {collection.description}
                </p>
              )}
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <span className="text-white/60 text-xs">
                  {total} élément{total !== 1 ? 's' : ''}
                </span>
                {collection.type && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur-sm">
                    <TypeIcon size={10} />
                    {TYPE_META[collection.type]?.label || collection.type}
                  </span>
                )}
              </div>
            </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── FILTRES (sticky, full width) ────────────────────────────────── */}
      {showFilters && (
        <div className="sticky top-0 bg-white border-b border-gray-200 z-10 shadow-sm">
          <div className="max-w-7xl mx-auto w-full px-6">
          {availableTypes.length > 1 && (
            <div className="pt-3 pb-2 flex flex-wrap gap-2 items-center">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide shrink-0">Type :</span>
              <button
                onClick={() => setTypeFilter('')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  !typeFilter ? 'text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                style={!typeFilter ? { backgroundColor: accent } : undefined}
              >
                Tout ({items.length})
              </button>
              {availableTypes.map(t => {
                const cnt = items.filter(i => i.type === t).length;
                return (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(typeFilter === t ? '' : t)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors flex items-center gap-1 ${
                      typeFilter === t ? 'text-white shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                    style={typeFilter === t ? { backgroundColor: accent } : undefined}
                  >
                    {TYPE_META[t]?.label || t}
                    <span className="opacity-70">({cnt})</span>
                  </button>
                );
              })}
            </div>
          )}

          {availableCats.length > 0 && (
            <div className={`${availableTypes.length > 1 ? 'pb-3' : 'py-3'} flex flex-wrap gap-2 items-center`}>
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide shrink-0">Catégorie :</span>
              <button
                onClick={() => setCatFilter('')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  !catFilter ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Toutes
              </button>
              {availableCats.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCatFilter(catFilter === cat ? '' : cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    catFilter === cat ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                  <span className="ml-1 opacity-60">
                    ({items.filter(i => i.categorie === cat).length})
                  </span>
                </button>
              ))}
            </div>
          )}
          </div>
        </div>
      )}

      {/* ── CONTENU ─────────────────────────────────────────────────────── */}
      <div className="p-6 max-w-7xl mx-auto w-full">

        {loading && (
          <div className="flex justify-center py-12 text-gray-400">
            <Loader2 size={24} className="animate-spin" />
          </div>
        )}

        {!loading && displayItems.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            <p className="text-lg font-medium mb-1">
              {typeFilter || catFilter ? 'Aucun élément pour ce filtre' : 'Collection vide'}
            </p>
            <p className="text-sm">
              {typeFilter || catFilter
                ? 'Essayez un autre filtre.'
                : 'Ajoutez des médias depuis l\'administration.'}
            </p>
          </div>
        )}

        {/* Grille photos */}
        {!loading && photoItems.length > 0 && (
          <section className={videoItems.length > 0 || audioItems.length > 0 || docItems.length > 0 ? 'mb-10' : ''}>
            {availableTypes.length > 1 && (
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Camera size={14} className="text-blue-500" />Photos
                <span className="font-normal text-gray-400">({photoItems.length})</span>
              </h2>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
              {photoItems.map((item, idx) => (
                <button
                  key={item._id}
                  onClick={() => setLbIndex(idx)}
                  className="group relative aspect-square overflow-hidden rounded-xl bg-gray-200 hover:shadow-lg transition-all"
                >
                  <img
                    src={`${API_BASE}/media/${item._id}/thumb`}
                    alt={item.titre}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />
                  <p className="absolute bottom-0 left-0 right-0 px-2 pb-2 text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity line-clamp-1">
                    {item.titre}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Grille vidéos */}
        {!loading && videoItems.length > 0 && (
          <section className={audioItems.length > 0 || docItems.length > 0 ? 'mb-10' : ''}>
            {availableTypes.length > 1 && (
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Film size={14} className="text-purple-500" />Vidéos
                <span className="font-normal text-gray-400">({videoItems.length})</span>
              </h2>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {videoItems.map(item => (
                <button
                  key={item._id}
                  onClick={() => setVideoItem(item)}
                  className="group relative overflow-hidden rounded-2xl bg-gray-900 hover:shadow-xl transition-all text-left"
                >
                  {/* Thumbnail */}
                  <div className="aspect-video bg-gray-800 overflow-hidden">
                    <img
                      src={`${API_BASE}/media/${item._id}/thumb`}
                      alt={item.titre}
                      className="w-full h-full object-cover opacity-70 group-hover:opacity-50 group-hover:scale-105 transition-all duration-300"
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  </div>
                  {/* Play bouton */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:bg-white/35 group-hover:scale-110 transition-all shadow-lg">
                      <Play size={22} className="text-white ml-1" />
                    </div>
                  </div>
                  {/* Titre */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent px-4 py-3">
                    <p className="text-white text-sm font-semibold line-clamp-1">{item.titre}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {item.date && <p className="text-white/50 text-xs">{formatDate(item.date)}</p>}
                      {item.categorie && <p className="text-white/50 text-xs">• {item.categorie}</p>}
                    </div>
                  </div>
                  {item.fichier?.duree && (
                    <span className="absolute top-2 right-2 text-xs bg-black/70 text-white px-2 py-0.5 rounded-full">
                      {formatDuration(item.fichier.duree)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Liste audio */}
        {!loading && audioItems.length > 0 && (
          <section className={docItems.length > 0 ? 'mb-10' : ''}>
            {availableTypes.length > 1 && (
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Music2 size={14} className="text-amber-500" />Audio
                <span className="font-normal text-gray-400">({audioItems.length})</span>
              </h2>
            )}
            <div className="flex flex-col gap-2">
              {audioItems.map(item => (
                <AudioPlayer key={item._id} item={item} accent={accent} />
              ))}
            </div>
          </section>
        )}

        {/* Liste documents */}
        {!loading && docItems.length > 0 && (
          <section>
            {availableTypes.length > 1 && (
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <FileText size={14} className="text-green-600" />Documents
                <span className="font-normal text-gray-400">({docItems.length})</span>
              </h2>
            )}
            <div className="flex flex-col gap-2">
              {docItems.map(item => {
                const hasFile = !!item.fichier?.minio_key;
                return (
                  <div key={item._id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-4 hover:border-gray-200 hover:shadow-sm transition-all">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${hasFile ? 'bg-primary-50' : 'bg-gray-100'}`}>
                      <FileText size={16} className={hasFile ? 'text-primary-600' : 'text-gray-400'} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{item.titre}</p>
                      {item.description && <p className="text-xs text-gray-400 truncate">{item.description}</p>}
                      {item.categorie && <p className="text-xs text-gray-400 mt-0.5">{item.categorie}</p>}
                    </div>
                    {item.date && <span className="text-xs text-gray-400 shrink-0">{formatDate(item.date)}</span>}
                    {hasFile ? (
                      <a
                        href={`${API_BASE}/media/${item._id}/stream`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Télécharger"
                        className="shrink-0 p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        onClick={e => e.stopPropagation()}
                      >
                        <Download size={16} />
                      </a>
                    ) : (
                      <span className="shrink-0 text-xs text-gray-300 px-2">
                        Non dispo.
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* ── Lightbox ─────────────────────────────────────────────────────── */}
      {lbIndex !== null && (
        <Lightbox
          items={photoItems}
          index={lbIndex}
          onClose={() => setLbIndex(null)}
          onPrev={() => setLbIndex(i => (i! - 1 + photoItems.length) % photoItems.length)}
          onNext={() => setLbIndex(i => (i! + 1) % photoItems.length)}
        />
      )}

      {/* ── Video modal ──────────────────────────────────────────────────── */}
      {videoItem && (
        <VideoModal item={videoItem} onClose={() => setVideoItem(null)} />
      )}
    </div>
  );
}
