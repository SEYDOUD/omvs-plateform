'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import {
  Search, X, Download, ChevronLeft, ChevronRight,
  FileText, Filter, Calendar, Globe, BookOpen, Loader2,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface SearchHit {
  _id: string;
  resoludocId: string;
  titre: string;
  resume?: string;
  type?: string;
  langue?: string;
  collection?: string;
  dateEdition?: string;
  auteurs?: string[];
  mots_cles?: string[];
  fichier?: { minio_key?: string };
  highlights?: { titre?: string[]; resume?: string[] };
  _score?: number;
}

interface SearchResult {
  total: number;
  page: number;
  limit: number;
  hits: SearchHit[];
}

interface Facets {
  type: Record<string, number>;
  langue: Record<string, number>;
  collection: Record<string, number>;
  annee: Record<string, number>;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function sanitizeHighlight(html: string) {
  return html.replace(/<(?!\/?mark\b)[^>]+>/gi, '');
}

function formatDate(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('fr-FR', { year: 'numeric', month: 'short', day: 'numeric' });
}

function langLabel(code?: string) {
  const map: Record<string, string> = { fr: 'Français', ar: 'Arabe', en: 'Anglais', wo: 'Wolof' };
  return map[code ?? ''] ?? code ?? '—';
}

// ── Page wrapper (Suspense required for useSearchParams) ──────────────────────

export default function CataloguePage() {
  return (
    <Suspense fallback={<div className="p-8 text-gray-500">Chargement...</div>}>
      <CatalogueContent />
    </Suspense>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

function CatalogueContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // ── State
  const [inputValue, setInputValue]     = useState(searchParams.get('q') || '');
  const [query, setQuery]               = useState(searchParams.get('q') || '');
  const [filters, setFilters]           = useState({
    type:       searchParams.get('type') || '',
    langue:     searchParams.get('langue') || '',
    collection: searchParams.get('collection') || '',
    dateFrom:   searchParams.get('dateFrom') || '',
    dateTo:     searchParams.get('dateTo') || '',
  });
  const [page, setPage]                 = useState(Number(searchParams.get('page') || 1));
  const [results, setResults]           = useState<SearchResult | null>(null);
  const [facets, setFacets]             = useState<Facets | null>(null);
  const [loading, setLoading]           = useState(false);
  const [suggestions, setSuggestions]   = useState<string[]>([]);
  const [showSugg, setShowSugg]         = useState(false);
  const [filtersOpen, setFiltersOpen]   = useState(true);
  const debounceRef                     = useRef<ReturnType<typeof setTimeout>>();
  const suggestRef                      = useRef<ReturnType<typeof setTimeout>>();
  const searchBarRef                    = useRef<HTMLDivElement>(null);

  const LIMIT = 10;

  // ── Fetch facets once
  useEffect(() => {
    api.get('/search/facets').then(({ data }) => setFacets(data)).catch(() => {});
  }, []);

  // ── Trigger search when query/filters/page change
  const doSearch = useCallback(async (q: string, f: typeof filters, p: number) => {
    setLoading(true);
    try {
      const params: Record<string, any> = { q, ...f, page: p, limit: LIMIT };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const { data } = await api.get('/search', { params });
      setResults(data);
    } catch {
      setResults(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    doSearch(query, filters, page);
    // Sync URL
    const params = new URLSearchParams();
    if (query)          params.set('q',          query);
    if (filters.type)        params.set('type',       filters.type);
    if (filters.langue)      params.set('langue',     filters.langue);
    if (filters.collection)  params.set('collection', filters.collection);
    if (filters.dateFrom)    params.set('dateFrom',   filters.dateFrom);
    if (filters.dateTo)      params.set('dateTo',     filters.dateTo);
    if (page > 1)       params.set('page',        String(page));
    router.replace(`/catalogue${params.toString() ? '?' + params.toString() : ''}`, { scroll: false });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, filters, page]);

  // ── Debounced search input
  const handleInputChange = (val: string) => {
    setInputValue(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setQuery(val);
      setPage(1);
    }, 300);
    // Suggestions
    clearTimeout(suggestRef.current);
    if (val.length >= 2) {
      suggestRef.current = setTimeout(() => {
        api.get('/search/suggest', { params: { q: val } })
          .then(({ data }) => { setSuggestions(data); setShowSugg(true); })
          .catch(() => setSuggestions([]));
      }, 200);
    } else {
      setSuggestions([]);
      setShowSugg(false);
    }
  };

  const applyFilter = (key: keyof typeof filters, val: string) => {
    setFilters(prev => ({ ...prev, [key]: prev[key] === val ? '' : val }));
    setPage(1);
  };

  const clearAll = () => {
    setInputValue('');
    setQuery('');
    setFilters({ type: '', langue: '', collection: '', dateFrom: '', dateTo: '' });
    setPage(1);
  };

  const hasActiveFilters = query || Object.values(filters).some(Boolean);

  // ── Download
  const handleDownload = async (docId: string, titre: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const { data } = await api.get(`/documents/${docId}/download`);
      const a = document.createElement('a');
      a.href = data.url;
      a.download = data.filename || `${titre}.pdf`;
      a.target = '_blank';
      a.click();
    } catch {
      alert('Téléchargement indisponible');
    }
  };

  const totalPages = results ? Math.ceil(results.total / LIMIT) : 0;

  return (
    <>
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <BookOpen size={22} className="text-primary-600" />
            Catalogue de documents
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {results ? `${results.total.toLocaleString('fr-FR')} document${results.total !== 1 ? 's' : ''} disponibles` : 'Chargement…'}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full p-6 flex flex-col gap-4">

        {/* ── Barre de recherche ──────────────────────────────────────────── */}
        <div className="relative" ref={searchBarRef}>
          <div className="relative flex items-center">
            <Search size={18} className="absolute left-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              value={inputValue}
              onChange={e => handleInputChange(e.target.value)}
              onFocus={() => suggestions.length && setShowSugg(true)}
              onBlur={() => setTimeout(() => setShowSugg(false), 150)}
              placeholder="Chercher dans les documents OMVS…"
              className="form-input pl-11 pr-10 py-3 text-base rounded-xl shadow-sm"
            />
            {inputValue && (
              <button
                onClick={() => { setInputValue(''); setQuery(''); setPage(1); setSuggestions([]); }}
                className="absolute right-4 text-gray-400 hover:text-gray-600"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Suggestions dropdown */}
          {showSugg && suggestions.length > 0 && (
            <div className="absolute top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg z-50 overflow-hidden">
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onMouseDown={() => { setInputValue(s); setQuery(s); setPage(1); setShowSugg(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <Search size={13} className="text-gray-400 shrink-0" />
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Corps principal : filtres + résultats ──────────────────────── */}
        <div className="flex gap-5 items-start">

          {/* ── Sidebar filtres ───────────────────────────────────────────── */}
          <aside className="w-56 shrink-0 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                <Filter size={12} />Filtres
              </span>
              {hasActiveFilters && (
                <button onClick={clearAll} className="text-xs text-primary-600 hover:underline">
                  Tout effacer
                </button>
              )}
            </div>

            {/* Type */}
            <FilterSection
              title="Type"
              icon={FileText}
              items={facets?.type ?? {}}
              active={filters.type}
              onSelect={v => applyFilter('type', v)}
            />

            {/* Langue */}
            <FilterSection
              title="Langue"
              icon={Globe}
              items={facets?.langue ?? {}}
              active={filters.langue}
              onSelect={v => applyFilter('langue', v)}
              labelFn={langLabel}
            />

            {/* Collection */}
            <FilterSection
              title="Collection"
              icon={BookOpen}
              items={facets?.collection ?? {}}
              active={filters.collection}
              onSelect={v => applyFilter('collection', v)}
            />

            {/* Années */}
            {facets && Object.keys(facets.annee).length > 0 && (
              <FilterSection
                title="Année"
                icon={Calendar}
                items={facets.annee}
                active={''}
                onSelect={() => {}}
              />
            )}
          </aside>

          {/* ── Résultats ────────────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="flex items-center justify-center h-48 text-gray-400">
                <Loader2 size={28} className="animate-spin" />
              </div>
            ) : !results || results.hits.length === 0 ? (
              <div className="card p-12 text-center text-gray-500">
                <FileText size={36} className="mx-auto mb-3 text-gray-300" />
                <p className="font-medium">Aucun document trouvé</p>
                <p className="text-sm mt-1">Essayez d'autres mots-clés ou ajustez les filtres</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {results.hits.map(hit => (
                  <DocumentCard
                    key={hit._id}
                    hit={hit}
                    onDownload={handleDownload}
                  />
                ))}

                {/* Pagination */}
                {totalPages > 1 && (
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPage={p => { setPage(p); window.scrollTo(0, 0); }}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// ── Document Card ─────────────────────────────────────────────────────────────

function DocumentCard({
  hit,
  onDownload,
}: {
  hit: SearchHit;
  onDownload: (id: string, titre: string, e: React.MouseEvent) => void;
}) {
  const titleHtml = hit.highlights?.titre?.[0]
    ? sanitizeHighlight(hit.highlights.titre[0])
    : null;
  const resumeHtml = hit.highlights?.resume?.[0]
    ? sanitizeHighlight(hit.highlights.resume[0])
    : hit.resume?.slice(0, 200) + (hit.resume && hit.resume.length > 200 ? '…' : '');

  return (
    <a
      href={`/documents/${hit._id}`}
      className="card p-5 hover:shadow-md transition-shadow cursor-pointer block group"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Titre */}
          <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors leading-snug mb-1.5">
            {titleHtml
              ? <span dangerouslySetInnerHTML={{ __html: titleHtml }} />
              : hit.titre}
          </h3>

          {/* Extrait */}
          {resumeHtml && (
            <p className="text-sm text-gray-500 leading-relaxed mb-3 line-clamp-2"
               dangerouslySetInnerHTML={{ __html: resumeHtml }} />
          )}

          {/* Métadonnées */}
          <div className="flex flex-wrap items-center gap-2">
            {hit.type && (
              <span className="text-xs font-medium bg-primary-light text-primary-600 px-2 py-0.5 rounded-full capitalize">
                {hit.type}
              </span>
            )}
            {hit.langue && (
              <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                {langLabel(hit.langue)}
              </span>
            )}
            {hit.dateEdition && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <Calendar size={11} />
                {formatDate(hit.dateEdition)}
              </span>
            )}
            {hit.auteurs && hit.auteurs.length > 0 && (
              <span className="text-xs text-gray-400 truncate max-w-[180px]">
                {hit.auteurs.slice(0, 2).join(', ')}{hit.auteurs.length > 2 ? '…' : ''}
              </span>
            )}
          </div>
        </div>

        {/* Bouton téléchargement */}
        {hit.fichier?.minio_key && (
          <button
            onClick={e => onDownload(hit._id, hit.titre, e)}
            title="Télécharger"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:text-primary-600 hover:border-primary-300 hover:bg-primary-light transition-colors"
          >
            <Download size={15} />
          </button>
        )}
      </div>
    </a>
  );
}

// ── Filter Section ────────────────────────────────────────────────────────────

function FilterSection({
  title, icon: Icon, items, active, onSelect, labelFn,
}: {
  title: string;
  icon: React.ElementType;
  items: Record<string, number>;
  active: string;
  onSelect: (v: string) => void;
  labelFn?: (k: string) => string;
}) {
  const entries = Object.entries(items).slice(0, 10);
  if (entries.length === 0) return null;

  return (
    <div className="card p-3">
      <p className="text-xs font-semibold text-gray-600 flex items-center gap-1.5 mb-2">
        <Icon size={12} className="text-gray-400" />
        {title}
      </p>
      <div className="flex flex-col gap-0.5">
        {entries.map(([key, count]) => (
          <button
            key={key}
            onClick={() => onSelect(key)}
            className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
              active === key
                ? 'bg-primary-light text-primary-600 font-medium'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <span className="truncate">{labelFn ? labelFn(key) : key}</span>
            <span className={`text-xs ml-1 shrink-0 ${active === key ? 'text-primary-600' : 'text-gray-400'}`}>
              {count}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Pagination ────────────────────────────────────────────────────────────────

function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  const pages: (number | '...')[] = [];

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push('...');
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
    if (page < totalPages - 2) pages.push('...');
    pages.push(totalPages);
  }

  return (
    <div className="flex items-center justify-center gap-1 py-4">
      <button
        onClick={() => onPage(page - 1)}
        disabled={page === 1}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ChevronLeft size={15} />
      </button>

      {pages.map((p, i) =>
        p === '...' ? (
          <span key={`dots-${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p as number)}
            className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
              p === page
                ? 'bg-primary-600 text-white'
                : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        onClick={() => onPage(page + 1)}
        disabled={page === totalPages}
        className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ChevronRight size={15} />
      </button>
    </div>
  );
}
