'use client';

import { useState, useEffect, useRef } from 'react';
import { api, API_BASE } from '@/lib/api';
import { Header } from '@/components/layout/header';
import {
  Plus, Pencil, Trash2, Upload, X, Save, Loader2,
  GripVertical, Image as ImageIcon, Search, FolderOpen,
  Camera, Film, Music2, FileText, Map, BookOpen, Mic, Scroll,
  Folder, ChevronRight, ArrowLeft, LayoutGrid, List,
} from 'lucide-react';

// ── Type metadata ─────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TYPE_META: Record<string, { label: string; Icon: React.FC<any>; color: string }> = {
  photo:       { label: 'Photos',       Icon: Camera,    color: '#3b82f6' },
  video:       { label: 'Vidéos',       Icon: Film,      color: '#8b5cf6' },
  audio:       { label: 'Audio',        Icon: Music2,    color: '#f59e0b' },
  document:    { label: 'Documents',    Icon: FileText,  color: '#1a6b3a' },
  carte:       { label: 'Cartes',       Icon: Map,       color: '#06b6d4' },
  magazine:    { label: 'Magazines',    Icon: BookOpen,  color: '#ef4444' },
  discours:    { label: 'Discours',     Icon: Mic,       color: '#ec4899' },
  convention:  { label: 'Conventions',  Icon: Scroll,    color: '#6366f1' },
};

// ── Types ─────────────────────────────────────────────────────────────────────

interface Collection {
  _id: string;
  slug: string;
  nom: string;
  description?: string;
  icone?: string;
  couleur?: string;
  type?: string;
  acces_chatbot?: string;
  item_count?: number;
  has_cover?: boolean;
}

interface MediaItem {
  _id: string;
  titre: string;
  type?: string;
  categorie?: string;
  tags?: string[];
  date?: string;
  ordre: number;
}

const TYPES       = ['photo', 'video', 'audio', 'document', 'carte', 'magazine', 'discours', 'convention'];
const ACCES       = ['public', 'interne', 'exclu'];
const MEDIA_TYPES = ['photo', 'video', 'audio', 'document', 'carte'];

// ── Modal ─────────────────────────────────────────────────────────────────────

function Modal({ title, onClose, children, size = 'md' }: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const maxW = size === 'lg' ? 'max-w-3xl' : size === 'sm' ? 'max-w-md' : 'max-w-2xl';

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative z-10 bg-white rounded-2xl shadow-2xl w-full ${maxW} max-h-[92vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="font-bold text-gray-900 text-base">{title}</h2>
          <button onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="overflow-y-auto p-6">
          {children}
        </div>
      </div>
    </div>
  );
}

// ── CollectionForm ────────────────────────────────────────────────────────────

function CollectionForm({
  initial, onSave, onCancel,
}: {
  initial?: Partial<Collection>;
  onSave: (data: any, coverFile: File | null) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    nom:           initial?.nom           || '',
    slug:          initial?.slug          || '',
    description:   initial?.description   || '',
    couleur:       initial?.couleur       || '#1a6b3a',
    type:          initial?.type          || '',
    acces_chatbot: initial?.acces_chatbot || 'public',
  });
  const [coverFile, setCoverFile]     = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(
    initial?.has_cover ? `${API_BASE}/collections/${initial.slug}/cover` : null,
  );
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');

  const autoSlug = (nom: string) =>
    nom.toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const handleNom = (v: string) =>
    setForm(f => ({ ...f, nom: v, slug: initial?.slug ? f.slug : autoSlug(v) }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setError('');
    try { await onSave(form, coverFile); }
    catch (err: any) { setError(err?.response?.data?.message || 'Erreur'); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Nom *</label>
          <input className="form-input" value={form.nom} onChange={e => handleNom(e.target.value)} required />
        </div>
        <div>
          <label className="form-label">Slug *</label>
          <input className="form-input font-mono text-sm" value={form.slug}
            onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} required />
        </div>
      </div>

      <div>
        <label className="form-label">Description</label>
        <textarea className="form-input" rows={2} value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="form-label">Type</label>
          <select className="form-input" value={form.type}
            onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
            <option value="">— Sélectionner —</option>
            {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Couleur</label>
          <div className="flex gap-2">
            <input type="color" value={form.couleur}
              onChange={e => setForm(f => ({ ...f, couleur: e.target.value }))}
              className="w-10 h-10 rounded cursor-pointer border border-gray-200 shrink-0" />
            <input className="form-input flex-1 font-mono text-sm" value={form.couleur}
              onChange={e => setForm(f => ({ ...f, couleur: e.target.value }))} />
          </div>
        </div>
        <div>
          <label className="form-label">Accès chatbot</label>
          <select className="form-input" value={form.acces_chatbot}
            onChange={e => setForm(f => ({ ...f, acces_chatbot: e.target.value }))}>
            {ACCES.map(a => <option key={a}>{a}</option>)}
          </select>
        </div>
      </div>

      {/* Cover image */}
      <div>
        <label className="form-label">Image de couverture</label>
        <div className="flex items-center gap-3 cursor-pointer"
          onClick={() => coverInputRef.current?.click()}>
          <div className="w-20 h-14 rounded-xl overflow-hidden border-2 border-dashed border-gray-200 hover:border-primary-400 transition-colors flex items-center justify-center bg-gray-50 shrink-0">
            {coverPreview
              ? <img src={coverPreview} className="w-full h-full object-cover" alt="cover" />
              : <ImageIcon size={20} className="text-gray-300" />}
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">
              {coverFile ? coverFile.name : 'Choisir une image…'}
            </p>
            <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WebP recommandé</p>
          </div>
        </div>
        <input ref={coverInputRef} type="file" className="hidden" accept="image/*"
          onChange={e => {
            const f = e.target.files?.[0];
            if (f) { setCoverFile(f); setCoverPreview(URL.createObjectURL(f)); }
          }} />
      </div>

      {error && <p className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

      <div className="flex gap-2 justify-end pt-2 border-t border-gray-100">
        <button type="button" onClick={onCancel} className="btn-outline text-sm">Annuler</button>
        <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 text-sm disabled:opacity-60">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {initial?._id ? 'Enregistrer' : 'Créer la collection'}
        </button>
      </div>
    </form>
  );
}

// ── TagsInput ─────────────────────────────────────────────────────────────────

function TagsInput({ value, onChange, suggestions = [] }: {
  value: string;
  onChange: (v: string) => void;
  suggestions?: string[];
}) {
  const [input, setInput]       = useState('');
  const [showSugg, setShowSugg] = useState(false);
  const tags = value ? value.split(',').map(t => t.trim()).filter(Boolean) : [];

  const addTag = (tag: string) => {
    const t = tag.trim();
    if (!t || tags.includes(t)) { setInput(''); return; }
    onChange([...tags, t].join(', '));
    setInput('');
  };

  const filteredSugg = suggestions.filter(
    s => s.toLowerCase().includes(input.toLowerCase()) && !tags.includes(s)
  );

  return (
    <div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-1.5">
          {tags.map(tag => (
            <span key={tag} className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">
              {tag}
              <button type="button" className="hover:text-red-500 font-bold"
                onClick={() => onChange(tags.filter(t => t !== tag).join(', '))}>×</button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <input className="form-input text-sm" value={input}
          onChange={e => { setInput(e.target.value); setShowSugg(true); }}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(input); } }}
          onFocus={() => setShowSugg(true)}
          onBlur={() => setTimeout(() => setShowSugg(false), 150)}
          placeholder="Ajouter un tag, puis Entrée…" />
        {showSugg && filteredSugg.length > 0 && (
          <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-36 overflow-auto">
            {filteredSugg.map(s => (
              <button key={s} type="button"
                className="w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 text-gray-700"
                onMouseDown={() => { addTag(s); setShowSugg(false); }}>
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── UploadForm (sans toggle interne — affiché dans un Modal) ──────────────────

function UploadForm({ collectionSlug, existingCats, existingTags, onSuccess, onClose }: {
  collectionSlug: string;
  existingCats?: string[];
  existingTags?: string[];
  onSuccess: () => void;
  onClose?: () => void;
}) {
  const [file, setFile]    = useState<File | null>(null);
  const [form, setForm]    = useState({ titre: '', type: '', categorie: '', tags: '', acces_chatbot: 'public', date: '' });
  const [uploading, setUp] = useState(false);
  const [error, setError]  = useState('');
  const inputRef           = useRef<HTMLInputElement>(null);

  const guessType = (mime: string) => {
    if (mime.startsWith('image/')) return 'photo';
    if (mime.startsWith('video/')) return 'video';
    if (mime.startsWith('audio/')) return 'audio';
    return 'document';
  };

  const handleFile = (f: File) => {
    setFile(f);
    setForm(prev => ({ ...prev, titre: f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' '), type: guessType(f.type) }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUp(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      await api.post(`/media/upload/${collectionSlug}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      onSuccess();
      onClose?.();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erreur upload');
    } finally {
      setUp(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {/* Drop zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          file ? 'border-primary-400 bg-primary-50/40' : 'border-gray-300 hover:border-primary-400'
        }`}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
      >
        {file ? (
          <div className="flex items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
              <FileText size={18} className="text-primary-600" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-primary-700">{file.name}</p>
              <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(0)} Ko</p>
            </div>
            <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }}
              className="ml-2 text-gray-400 hover:text-red-500 transition-colors">
              <X size={16} />
            </button>
          </div>
        ) : (
          <>
            <Upload size={28} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm text-gray-500">Glisser-déposer ou <span className="text-primary-600 font-medium">choisir un fichier</span></p>
            <p className="text-xs text-gray-400 mt-1">Images, vidéos, audio, PDF</p>
          </>
        )}
        <input ref={inputRef} type="file" className="hidden"
          accept="image/*,video/*,audio/*,application/pdf"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Titre *</label>
          <input className="form-input" value={form.titre}
            onChange={e => setForm(f => ({ ...f, titre: e.target.value }))} required />
        </div>
        <div>
          <label className="form-label">Type</label>
          <select className="form-input" value={form.type}
            onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
            <option value="">Auto-détecté</option>
            {MEDIA_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">Catégorie</label>
          <input className="form-input" list={`cats-${collectionSlug}`} value={form.categorie}
            onChange={e => setForm(f => ({ ...f, categorie: e.target.value }))}
            placeholder="Choisir ou saisir…" />
          <datalist id={`cats-${collectionSlug}`}>
            {(existingCats || []).map(c => <option key={c} value={c} />)}
          </datalist>
        </div>
        <div>
          <label className="form-label">
            Date de l'événement
            <span className="text-gray-400 font-normal ml-1 text-xs">(photo, réunion…)</span>
          </label>
          <input type="date" className="form-input" value={form.date}
            onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
        </div>
      </div>

      <div>
        <label className="form-label">Tags</label>
        <TagsInput value={form.tags} onChange={v => setForm(f => ({ ...f, tags: v }))} suggestions={existingTags || []} />
      </div>

      <div className="w-1/2">
        <label className="form-label">Accès chatbot</label>
        <select className="form-input" value={form.acces_chatbot}
          onChange={e => setForm(f => ({ ...f, acces_chatbot: e.target.value }))}>
          {ACCES.map(a => <option key={a}>{a}</option>)}
        </select>
      </div>

      {error && <p className="text-red-500 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

      <div className="flex gap-2 justify-end pt-2 border-t border-gray-100">
        {onClose && (
          <button type="button" onClick={onClose} className="btn-outline text-sm">Annuler</button>
        )}
        <button type="submit" disabled={!file || uploading}
          className="btn-primary flex items-center gap-2 text-sm disabled:opacity-60">
          {uploading ? <><Loader2 size={14} className="animate-spin" />Envoi en cours…</> : <><Upload size={14} />Uploader le fichier</>}
        </button>
      </div>
    </form>
  );
}

// ── FolderSidebar ─────────────────────────────────────────────────────────────

function FolderSidebar({ collections, selectedType, onSelect }: {
  collections: Collection[];
  selectedType: string;
  onSelect: (type: string) => void;
}) {
  const types = Array.from(new Set(collections.map(c => c.type).filter(Boolean))) as string[];

  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest px-3 mb-3">Dossiers</p>

      <button
        onClick={() => onSelect('')}
        className={`flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
          !selectedType
            ? 'bg-primary-50 text-primary-700 border border-primary-200'
            : 'text-gray-600 hover:bg-gray-100'
        }`}
      >
        <FolderOpen size={16} className={!selectedType ? 'text-primary-600' : 'text-gray-400'} />
        <span className="flex-1">Toutes</span>
        <span className={`text-xs font-semibold px-1.5 py-0.5 rounded-full ${
          !selectedType ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-500'
        }`}>
          {collections.length}
        </span>
      </button>

      {types.length > 0 && <div className="my-2 border-t border-gray-100" />}

      {types.map(type => {
        const meta     = TYPE_META[type];
        const Icon     = meta?.Icon || Folder;
        const count    = collections.filter(c => c.type === type).length;
        const isActive = selectedType === type;
        const color    = meta?.color || '#1a6b3a';
        return (
          <button key={type}
            onClick={() => onSelect(isActive ? '' : type)}
            className={`flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
              isActive ? 'border' : 'text-gray-600 hover:bg-gray-100'
            }`}
            style={isActive ? { backgroundColor: `${color}12`, borderColor: `${color}40`, color } : undefined}
          >
            <Icon size={16} style={{ color: isActive ? color : '#9ca3af' }} />
            <span className="flex-1">{meta?.label || type}</span>
            <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full"
              style={isActive
                ? { backgroundColor: `${color}20`, color }
                : { backgroundColor: '#f3f4f6', color: '#6b7280' }}>
              {count}
            </span>
          </button>
        );
      })}

      {collections.some(c => !c.type) && (
        <>
          <div className="my-2 border-t border-gray-100" />
          <button
            onClick={() => onSelect(selectedType === '__none' ? '' : '__none')}
            className={`flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
              selectedType === '__none' ? 'bg-gray-100 text-gray-700 border border-gray-200' : 'text-gray-500 hover:bg-gray-50'
            }`}
          >
            <Folder size={16} className="text-gray-300" />
            <span className="flex-1">Sans type</span>
            <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">
              {collections.filter(c => !c.type).length}
            </span>
          </button>
        </>
      )}
    </div>
  );
}

// ── CollectionCard ────────────────────────────────────────────────────────────

function CollectionCard({ col, viewMode, onOpen, onEdit, onDelete }: {
  col: Collection;
  viewMode: 'grid' | 'list';
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const meta   = TYPE_META[col.type || ''];
  const Icon   = meta?.Icon || Folder;
  const accent = col.couleur || meta?.color || '#1a6b3a';

  if (viewMode === 'list') {
    return (
      <div className="bg-white border border-gray-200 rounded-xl hover:border-gray-300 hover:shadow-sm transition-all flex items-center gap-3 p-3 group">
        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 flex items-center justify-center cursor-pointer"
          style={{ background: `${accent}15` }} onClick={onOpen}>
          {col.has_cover
            ? <img src={`${API_BASE}/collections/${col.slug}/cover`} alt="" className="w-full h-full object-cover" />
            : <Icon size={22} strokeWidth={1.4} style={{ color: accent }} />}
        </div>
        <div className="flex-1 min-w-0 cursor-pointer" onClick={onOpen}>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-gray-900 text-sm truncate">{col.nom}</p>
            {col.type && (
              <span className="text-xs px-1.5 py-0.5 rounded-full font-medium text-white shrink-0"
                style={{ backgroundColor: accent }}>
                {meta?.label || col.type}
              </span>
            )}
          </div>
          {col.description && <p className="text-xs text-gray-400 truncate mt-0.5">{col.description}</p>}
          <p className="text-xs text-gray-300 font-mono mt-0.5">{col.slug}</p>
        </div>
        <span className="text-xs text-gray-400 shrink-0 mr-2">
          {col.item_count ?? 0} média{(col.item_count ?? 0) !== 1 ? 's' : ''}
        </span>
        <div className="flex items-center gap-0.5 shrink-0">
          <button onClick={onOpen} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-gray-100 rounded-lg transition-colors" title="Gérer">
            <ChevronRight size={15} />
          </button>
          <button onClick={onEdit} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Modifier">
            <Pencil size={14} />
          </button>
          <button onClick={onDelete} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Supprimer">
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-gray-300 hover:shadow-lg transition-all group">
      <div className="h-36 relative cursor-pointer overflow-hidden flex items-center justify-center"
        style={{ background: `linear-gradient(145deg, ${accent}15, ${accent}30)` }}
        onClick={onOpen}>
        {col.has_cover ? (
          <img src={`${API_BASE}/collections/${col.slug}/cover`} alt={col.nom}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <Icon size={48} strokeWidth={1.2} style={{ color: accent, opacity: 0.4 }} />
        )}
        {col.type && (
          <div className="absolute top-2 left-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full text-white"
              style={{ backgroundColor: accent }}>
              <Icon size={10} />{meta?.label || col.type}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button onClick={e => { e.stopPropagation(); onEdit(); }}
            className="p-2 bg-white/90 rounded-lg text-gray-700 hover:bg-white transition-colors"><Pencil size={14} /></button>
          <button onClick={e => { e.stopPropagation(); onDelete(); }}
            className="p-2 bg-white/90 rounded-lg text-red-600 hover:bg-white transition-colors"><Trash2 size={14} /></button>
        </div>
        <span className="absolute bottom-2 right-2 text-xs font-semibold bg-black/60 text-white px-2 py-0.5 rounded-full">
          {col.item_count ?? 0} média{(col.item_count ?? 0) !== 1 ? 's' : ''}
        </span>
      </div>
      <div className="p-3 cursor-pointer border-t-2" style={{ borderColor: `${accent}50` }} onClick={onOpen}>
        <p className="font-semibold text-gray-900 text-sm truncate group-hover:text-primary-600 transition-colors">{col.nom}</p>
        {col.description && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{col.description}</p>}
        <p className="text-xs text-gray-300 font-mono mt-1 truncate">{col.slug}</p>
      </div>
    </div>
  );
}

// ── CollectionDetailAdmin ─────────────────────────────────────────────────────

function CollectionDetailAdmin({ col: initialCol, onBack, onDeleted }: {
  col: Collection;
  onBack: () => void;
  onDeleted: () => void;
}) {
  const [col, setCol]               = useState(initialCol);
  const [items, setItems]           = useState<MediaItem[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showEditModal, setShowEditModal]     = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [dragOver, setDragOver]     = useState<number | null>(null);
  const dragIdx                     = useRef<number | null>(null);
  const [search, setSearch]         = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const meta   = TYPE_META[col.type || ''];
  const Icon   = meta?.Icon || Folder;
  const accent = col.couleur || meta?.color || '#1a6b3a';

  const loadItems = () => {
    setLoading(true);
    api.get(`/collections/${col.slug}`, { params: { limit: 200 } })
      .then(({ data }) => setItems(data.items))
      .finally(() => setLoading(false));
  };

  useEffect(loadItems, [col.slug]);

  const existingCats = Array.from(new Set(items.map(i => i.categorie).filter(Boolean))) as string[];
  const existingTags = Array.from(new Set(items.flatMap(i => i.tags || []).filter(Boolean))) as string[];
  const itemTypes    = Array.from(new Set(items.map(i => i.type).filter(Boolean))) as string[];

  const deleteItem = async (id: string) => {
    if (!confirm('Supprimer ce média ?')) return;
    await api.delete(`/media/${id}`);
    setItems(prev => prev.filter(i => i._id !== id));
  };

  const handleDrop = async (toIdx: number) => {
    if (dragIdx.current === null || dragIdx.current === toIdx) return;
    const reordered = [...items];
    const [moved] = reordered.splice(dragIdx.current, 1);
    reordered.splice(toIdx, 0, moved);
    setItems(reordered);
    setDragOver(null);
    await api.post('/media/reorder', { ids: reordered.map(i => i._id) });
  };

  const doUploadCover = async (slug: string, file: File) => {
    const fd = new FormData();
    fd.append('cover', file);
    await api.post(`/collections/${slug}/cover`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  };

  const handleSaveEdit = async (form: any, coverFile: File | null) => {
    const { slug: _ignored, ...patchBody } = form;
    await api.patch(`/collections/${col.slug}`, patchBody);
    if (coverFile) await doUploadCover(col.slug, coverFile);
    setCol(prev => ({ ...prev, ...patchBody, has_cover: coverFile ? true : prev.has_cover }));
    setShowEditModal(false);
  };

  const handleDeleteCollection = async () => {
    if (!confirm(`Supprimer la collection "${col.nom}" et tous ses médias ?`)) return;
    await api.delete(`/collections/${col.slug}`);
    onDeleted();
  };

  const filteredItems = items.filter(i => {
    if (typeFilter && i.type !== typeFilter) return false;
    if (search && !i.titre.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col gap-5">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm">
        <button onClick={onBack} className="flex items-center gap-1.5 text-gray-500 hover:text-gray-800 transition-colors font-medium">
          <ArrowLeft size={14} />Collections
        </button>
        {col.type && (
          <>
            <ChevronRight size={13} className="text-gray-300" />
            <span className="text-gray-400">{meta?.label || col.type}</span>
          </>
        )}
        <ChevronRight size={13} className="text-gray-300" />
        <span className="font-semibold text-gray-800">{col.nom}</span>
      </nav>

      {/* Collection header */}
      <div className="card overflow-hidden">
        <div
          className="h-36 relative flex items-end"
          style={{
            backgroundImage: col.has_cover ? `url(${API_BASE}/collections/${col.slug}/cover)` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundColor: accent,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
          <div className="relative z-10 px-5 pb-4 flex items-end gap-3 w-full">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)' }}>
              <Icon size={20} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-white text-lg leading-tight">{col.nom}</h2>
              {col.description && <p className="text-white/70 text-xs truncate mt-0.5">{col.description}</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => setShowEditModal(true)}
                className="flex items-center gap-1.5 text-xs font-medium bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-lg transition-colors border border-white/20">
                <Pencil size={12} />Modifier
              </button>
              <button onClick={handleDeleteCollection}
                className="flex items-center gap-1.5 text-xs font-medium bg-red-500/80 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg transition-colors">
                <Trash2 size={12} />Supprimer
              </button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 divide-x divide-gray-100 border-t border-gray-100">
          {[
            { value: items.length,       label: 'Médias' },
            { value: existingCats.length, label: 'Catégories' },
            { value: existingTags.length, label: 'Tags' },
          ].map(({ value, label }) => (
            <div key={label} className="p-4 text-center">
              <p className="text-2xl font-bold text-gray-800">{value}</p>
              <p className="text-xs text-gray-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Toolbar : ajouter + recherche + filtres */}
      <div className="flex items-center gap-3 flex-wrap">
        <button onClick={() => setShowUploadModal(true)}
          className="btn-primary flex items-center gap-2 text-sm shrink-0">
          <Upload size={14} />Ajouter un média
        </button>

        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un média…"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 bg-white" />
        </div>

        {itemTypes.length > 1 && (
          <div className="flex gap-1 flex-wrap">
            <button onClick={() => setTypeFilter('')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                !typeFilter ? 'bg-gray-700 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}>
              Tous ({items.length})
            </button>
            {itemTypes.map(t => {
              const tm = TYPE_META[t];
              return (
                <button key={t} onClick={() => setTypeFilter(typeFilter === t ? '' : t)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    typeFilter === t ? 'text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                  style={typeFilter === t ? { backgroundColor: tm?.color || '#1a6b3a' } : undefined}>
                  {tm?.label || t} ({items.filter(i => i.type === t).length})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Liste médias */}
      {loading ? (
        <div className="flex justify-center py-12 text-gray-400">
          <Loader2 size={24} className="animate-spin" />
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-14 text-center text-gray-400">
          <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
            <Upload size={24} className="opacity-40" />
          </div>
          <p className="font-medium">{search || typeFilter ? 'Aucun résultat' : 'Aucun média pour l\'instant'}</p>
          <p className="text-sm mt-1">
            {search || typeFilter ? 'Modifiez votre recherche.' : 'Cliquez sur "Ajouter un média" pour commencer.'}
          </p>
          {!search && !typeFilter && (
            <button onClick={() => setShowUploadModal(true)}
              className="btn-primary inline-flex items-center gap-2 text-sm mt-4">
              <Upload size={14} />Ajouter un média
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
            <p className="text-xs font-medium text-gray-500">
              {filteredItems.length} média{filteredItems.length !== 1 ? 's' : ''}
              {(search || typeFilter) && items.length !== filteredItems.length ? ` sur ${items.length}` : ''}
            </p>
            <p className="text-xs text-gray-400">Glisser pour réordonner</p>
          </div>
          {filteredItems.map((item, idx) => {
            const iMeta  = TYPE_META[item.type || ''];
            const IIcon  = iMeta?.Icon || FileText;
            const iColor = iMeta?.color || '#9ca3af';
            const isLast = idx === filteredItems.length - 1;
            return (
              <div
                key={item._id}
                draggable
                onDragStart={() => { dragIdx.current = idx; }}
                onDragOver={e => { e.preventDefault(); setDragOver(idx); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={() => handleDrop(idx)}
                className={`flex items-center gap-3 px-4 py-3 transition-colors ${
                  dragOver === idx ? 'bg-primary-50' : 'hover:bg-gray-50'
                } ${!isLast ? 'border-b border-gray-100' : ''}`}
              >
                <GripVertical size={14} className="text-gray-300 cursor-grab shrink-0" />

                {item.type === 'photo' ? (
                  <img src={`${API_BASE}/media/${item._id}/thumb`} alt={item.titre}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 bg-gray-100"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                ) : (
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `${iColor}15` }}>
                    <IIcon size={18} style={{ color: iColor }} />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{item.titre}</p>
                  <div className="flex gap-1.5 flex-wrap mt-0.5">
                    {item.type && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: iColor }}>
                        {iMeta?.label || item.type}
                      </span>
                    )}
                    {item.categorie && (
                      <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">{item.categorie}</span>
                    )}
                    {item.tags?.slice(0, 3).map(t => (
                      <span key={t} className="text-xs text-gray-400">#{t}</span>
                    ))}
                  </div>
                </div>

                {item.date && (
                  <span className="text-xs text-gray-400 shrink-0 hidden sm:block">
                    {new Date(item.date).toLocaleDateString('fr-FR')}
                  </span>
                )}

                <button onClick={() => deleteItem(item._id)}
                  className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0">
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal : modifier la collection */}
      {showEditModal && (
        <Modal title={`Modifier : ${col.nom}`} onClose={() => setShowEditModal(false)}>
          <CollectionForm initial={col} onSave={handleSaveEdit} onCancel={() => setShowEditModal(false)} />
        </Modal>
      )}

      {/* Modal : ajouter un média */}
      {showUploadModal && (
        <Modal title="Ajouter un média" onClose={() => setShowUploadModal(false)} size="lg">
          <UploadForm
            collectionSlug={col.slug}
            existingCats={existingCats}
            existingTags={existingTags}
            onSuccess={loadItems}
            onClose={() => setShowUploadModal(false)}
          />
        </Modal>
      )}
    </div>
  );
}

// ── Page principale ───────────────────────────────────────────────────────────

export default function AdminCollectionsPage() {
  const [collections, setCollections]   = useState<Collection[]>([]);
  const [loading, setLoading]           = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editCol, setEditCol]           = useState<Collection | null>(null);
  const [selectedType, setSelectedType] = useState('');
  const [selectedCol, setSelectedCol]   = useState<Collection | null>(null);
  const [search, setSearch]             = useState('');
  const [viewMode, setViewMode]         = useState<'grid' | 'list'>('grid');

  const load = () => {
    setLoading(true);
    api.get('/collections')
      .then(({ data }) => setCollections(data))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const doUploadCover = async (slug: string, file: File) => {
    const fd = new FormData();
    fd.append('cover', file);
    await api.post(`/collections/${slug}/cover`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  };

  const handleCreate = async (form: any, coverFile: File | null) => {
    const { data: col } = await api.post('/collections', form);
    if (coverFile) await doUploadCover(col.slug, coverFile);
    setShowCreateModal(false);
    load();
  };

  const handleUpdate = async (form: any, coverFile: File | null) => {
    if (!editCol) return;
    const { slug: _ignored, ...patchBody } = form;
    await api.patch(`/collections/${editCol.slug}`, patchBody);
    if (coverFile) await doUploadCover(editCol.slug, coverFile);
    setEditCol(null);
    load();
  };

  const handleDelete = async (slug: string) => {
    if (!confirm(`Supprimer la collection "${slug}" et tous ses médias ?`)) return;
    await api.delete(`/collections/${slug}`);
    load();
  };

  const filtered = collections.filter(c => {
    if (selectedType === '__none' && c.type) return false;
    if (selectedType && selectedType !== '__none' && c.type !== selectedType) return false;
    if (search && !c.nom.toLowerCase().includes(search.toLowerCase()) &&
        !c.description?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalMedia = collections.reduce((sum, c) => sum + (c.item_count || 0), 0);
  const withCover  = collections.filter(c => c.has_cover).length;
  const types      = Array.from(new Set(collections.map(c => c.type).filter(Boolean))) as string[];

  // ── Vue détail d'une collection ───────────────────────────────────────────

  if (selectedCol) {
    return (
      <>
        <Header title="Gestion des Collections" subtitle={selectedCol.nom} />
        <div className="p-6">
          <CollectionDetailAdmin
            col={selectedCol}
            onBack={() => { setSelectedCol(null); load(); }}
            onDeleted={() => { setSelectedCol(null); load(); }}
          />
        </div>
      </>
    );
  }

  // ── Vue liste/grille ──────────────────────────────────────────────────────

  return (
    <>
      <Header
        title="Gestion des Collections"
        subtitle={`${collections.length} collection${collections.length !== 1 ? 's' : ''} · ${totalMedia} médias`}
        action={
          <button onClick={() => setShowCreateModal(true)} className="btn-primary flex items-center gap-2 text-sm">
            <Plus size={14} />Nouvelle collection
          </button>
        }
      />

      <div className="flex flex-1 min-h-0">

        {/* ── Sidebar dossiers ──────────────────────────────────────────── */}
        <aside className="w-52 shrink-0 border-r border-gray-200 bg-white p-4" style={{ minHeight: 'calc(100vh - 64px)' }}>
          <FolderSidebar collections={collections} selectedType={selectedType} onSelect={setSelectedType} />
        </aside>

        {/* ── Contenu principal ─────────────────────────────────────────── */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-5">

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: collections.length, sub: `${types.length} type${types.length !== 1 ? 's' : ''}`, Icon: FolderOpen, bg: 'bg-primary-50', iconColor: 'text-primary-600' },
              { value: totalMedia,         sub: 'Médias au total',     Icon: Film,      bg: 'bg-purple-50', iconColor: 'text-purple-500' },
              { value: withCover,          sub: 'Avec couverture',     Icon: ImageIcon, bg: 'bg-amber-50',  iconColor: 'text-amber-500' },
            ].map(({ value, sub, Icon: SI, bg, iconColor }) => (
              <div key={sub} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                  <SI size={18} className={iconColor} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-800 leading-none">{value}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Barre recherche + toggle vue */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Rechercher une collection…"
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-200 bg-white" />
            </div>
            <div className="flex gap-1 shrink-0">
              <button onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                <LayoutGrid size={15} />
              </button>
              <button onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-primary-600 text-white' : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                <List size={15} />
              </button>
            </div>
          </div>

          {/* Titre du dossier actif */}
          {selectedType && selectedType !== '__none' && (() => {
            const meta = TYPE_META[selectedType];
            const Icon = meta?.Icon || Folder;
            return (
              <div className="flex items-center gap-2 -mb-2">
                <Icon size={16} style={{ color: meta?.color || '#1a6b3a' }} />
                <h2 className="text-sm font-semibold text-gray-700">{meta?.label || selectedType}</h2>
                <span className="text-xs text-gray-400">— {filtered.length} collection{filtered.length !== 1 ? 's' : ''}</span>
              </div>
            );
          })()}

          {/* Grille / liste */}
          {loading ? (
            <div className="flex justify-center py-16 text-gray-400"><Loader2 size={28} className="animate-spin" /></div>
          ) : filtered.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-gray-300 p-16 text-center text-gray-400">
              <Folder size={44} className="mx-auto mb-3 opacity-20" />
              <p className="font-medium">{search ? 'Aucune collection trouvée' : 'Dossier vide'}</p>
              <p className="text-sm mt-1">
                {search ? 'Essayez un autre terme.' : 'Créez une collection via le bouton "+ Nouvelle collection".'}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map(col => (
                <CollectionCard key={col.slug} col={col} viewMode="grid"
                  onOpen={() => setSelectedCol(col)}
                  onEdit={() => setEditCol(col)}
                  onDelete={() => handleDelete(col.slug)} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {filtered.map(col => (
                <CollectionCard key={col.slug} col={col} viewMode="list"
                  onOpen={() => setSelectedCol(col)}
                  onEdit={() => setEditCol(col)}
                  onDelete={() => handleDelete(col.slug)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal : nouvelle collection */}
      {showCreateModal && (
        <Modal title="Nouvelle collection" onClose={() => setShowCreateModal(false)}>
          <CollectionForm onSave={handleCreate} onCancel={() => setShowCreateModal(false)} />
        </Modal>
      )}

      {/* Modal : modifier une collection */}
      {editCol && (
        <Modal title={`Modifier : ${editCol.nom}`} onClose={() => setEditCol(null)}>
          <CollectionForm initial={editCol} onSave={handleUpdate} onCancel={() => setEditCol(null)} />
        </Modal>
      )}
    </>
  );
}
