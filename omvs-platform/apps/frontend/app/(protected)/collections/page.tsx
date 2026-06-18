'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { api, API_BASE } from '@/lib/api';
import {
  Loader2, Search, Camera, Film, Music2, FileText,
  Map, BookOpen, Mic, Scroll, Folder, FolderOpen, Grid3x3, List,
} from 'lucide-react';

// ── Type metadata avec icônes Lucide ──────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TYPE_META: Record<string, { label: string; Icon: React.FC<any>; color: string }> = {
  photo:      { label: 'Photos',      Icon: Camera,    color: '#3b82f6' },
  video:      { label: 'Vidéos',      Icon: Film,      color: '#8b5cf6' },
  audio:      { label: 'Audio',       Icon: Music2,    color: '#f59e0b' },
  document:   { label: 'Documents',   Icon: FileText,  color: '#1a6b3a' },
  carte:      { label: 'Cartes',      Icon: Map,       color: '#06b6d4' },
  magazine:   { label: 'Magazines',   Icon: BookOpen,  color: '#ef4444' },
  discours:   { label: 'Discours',    Icon: Mic,       color: '#ec4899' },
  convention: { label: 'Conventions', Icon: Scroll,    color: '#6366f1' },
};

interface Collection {
  _id: string;
  slug: string;
  nom: string;
  description?: string;
  couleur?: string;
  type?: string;
  item_count: number;
  has_cover?: boolean;
}

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading]         = useState(true);
  const [typeFilter, setTypeFilter]   = useState('');
  const [search, setSearch]           = useState('');
  const [viewMode, setViewMode]       = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    api.get('/collections')
      .then(({ data }) => setCollections(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const types = Array.from(new Set(collections.map(c => c.type).filter(Boolean))) as string[];

  const filtered = collections.filter(c => {
    if (typeFilter && c.type !== typeFilter) return false;
    if (search && !c.nom.toLowerCase().includes(search.toLowerCase()) &&
        !c.description?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      {/* ── En-tête ──────────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <FolderOpen size={22} className="text-primary-600" />
                Collections Digitales
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Archives audiovisuelles, photographiques et documentaires de l'OMVS
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-100'}`}
              >
                <Grid3x3 size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'text-gray-400 hover:bg-gray-100'}`}
              >
                <List size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">

        {/* ── Barre de recherche ────────────────────────────────────────── */}
        <div className="relative mb-3">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher une collection…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 bg-white"
          />
        </div>

        {/* ── Filtres par type ──────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-1.5 mb-6">
          <button
            onClick={() => setTypeFilter('')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              !typeFilter ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Folder size={13} />
            Tout ({collections.length})
          </button>
          {types.map(t => {
            const meta = TYPE_META[t];
            const Icon = meta?.Icon || Folder;
            const count = collections.filter(c => c.type === t).length;
            return (
              <button
                key={t}
                onClick={() => setTypeFilter(typeFilter === t ? '' : t)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  typeFilter === t ? 'text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
                style={typeFilter === t ? { backgroundColor: meta?.color || '#1a6b3a' } : undefined}
              >
                <Icon size={13} />
                {meta?.label || t} ({count})
              </button>
            );
          })}
        </div>

        {/* ── Grille / liste ────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="card overflow-hidden animate-pulse">
                <div className="h-40 bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-100 rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <Folder size={48} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">
              {search || typeFilter ? 'Aucun résultat' : 'Aucune collection'}
            </p>
            <p className="text-sm mt-1">
              {search || typeFilter ? 'Modifiez votre recherche ou filtre.' : 'Créez des collections depuis l\'administration.'}
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          /* ── Vue grille (dossiers) ──────────────────────────────────── */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(col => {
              const meta = TYPE_META[col.type || ''];
              const Icon = meta?.Icon || Folder;
              const accent = col.couleur || meta?.color || '#1a6b3a';
              return (
                <Link
                  key={col.slug}
                  href={`/collections/${col.slug}`}
                  className="group bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all overflow-hidden"
                >
                  {/* Cover */}
                  <div
                    className="relative h-44 overflow-hidden flex items-center justify-center"
                    style={{ background: `linear-gradient(145deg, ${accent}15, ${accent}30)` }}
                  >
                    {col.has_cover ? (
                      <img
                        src={`${API_BASE}/collections/${col.slug}/cover`}
                        alt={col.nom}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 opacity-50">
                        <Icon size={52} strokeWidth={1.2} style={{ color: accent }} />
                      </div>
                    )}
                    {/* Overlay avec type badge */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="absolute top-2.5 left-2.5">
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: accent }}
                      >
                        <Icon size={10} />
                        {meta?.label || col.type || 'Dossier'}
                      </span>
                    </div>
                    {col.item_count > 0 && (
                      <span className="absolute bottom-2 right-2 text-xs font-semibold bg-black/60 text-white px-2 py-0.5 rounded-full">
                        {col.item_count} élément{col.item_count > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="p-3.5 border-t-2" style={{ borderColor: accent + '60' }}>
                    <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors text-sm leading-snug">
                      {col.nom}
                    </h3>
                    {col.description && (
                      <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">
                        {col.description}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          /* ── Vue liste ──────────────────────────────────────────────── */
          <div className="flex flex-col gap-1.5">
            {filtered.map(col => {
              const meta = TYPE_META[col.type || ''];
              const Icon = meta?.Icon || Folder;
              const accent = col.couleur || meta?.color || '#1a6b3a';
              return (
                <Link
                  key={col.slug}
                  href={`/collections/${col.slug}`}
                  className="group bg-white rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all p-3.5 flex items-center gap-4"
                >
                  {/* Miniature */}
                  <div
                    className="w-14 h-14 rounded-lg overflow-hidden shrink-0 flex items-center justify-center"
                    style={{ background: `${accent}20` }}
                  >
                    {col.has_cover ? (
                      <img
                        src={`${API_BASE}/collections/${col.slug}/cover`}
                        alt={col.nom}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Icon size={24} strokeWidth={1.4} style={{ color: accent }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors text-sm">
                        {col.nom}
                      </h3>
                      {col.type && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded font-medium text-white"
                          style={{ backgroundColor: accent }}
                        >
                          {meta?.label || col.type}
                        </span>
                      )}
                    </div>
                    {col.description && (
                      <p className="text-xs text-gray-400 mt-0.5 truncate">{col.description}</p>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">
                    {col.item_count} élément{col.item_count > 1 ? 's' : ''}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
