'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { PublicNavbar } from '@/components/layout/public-navbar';
import { api, API_BASE } from '@/lib/api';
import {
  Search, BookOpen, Download, MessageSquare, ArrowRight,
  Droplets, Zap, Anchor, Wheat, Trees, Scale,
  MapPin, Globe, FileText, Film, Camera, Music2, Folder,
  ChevronRight,
} from 'lucide-react';

// ── Logo SVG OMVS ─────────────────────────────────────────────────────────────

function OmvsLogo({ size = 48 }: { size?: number }) {
  return (
    <img
      src="/logo-omvs.jpg"
      alt="Logo OMVS"
      width={size}
      height={size}
      style={{ objectFit: 'contain' }}
    />
  );
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface Collection {
  slug: string;
  nom: string;
  description?: string;
  type?: string;
  item_count: number;
  has_cover?: boolean;
  couleur?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const TYPE_ICONS: Record<string, { Icon: React.FC<any>; color: string }> = {
  photo:      { Icon: Camera,    color: '#3b82f6' },
  video:      { Icon: Film,      color: '#8b5cf6' },
  audio:      { Icon: Music2,    color: '#f59e0b' },
  document:   { Icon: FileText,  color: '#1a6b3a' },
};

// ── Page ──────────────────────────────────────────────────────────────────────

export default function HomePage() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [collections, setCollections] = useState<Collection[]>([]);

  useEffect(() => {
    api.get('/collections').then(({ data }) => setCollections(data)).catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/catalogue?q=${encodeURIComponent(q.trim())}`);
    else router.push('/catalogue');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <PublicNavbar />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="relative text-white overflow-hidden" style={{
        backgroundImage: 'url(/hero-banner.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundColor: '#1f4c09',
      }}>
        {/* Overlay gradient sombre pour lisibilité */}
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(160deg, rgba(29,75,14,0.88) 0%, rgba(26,86,176,0.65) 100%)',
        }} />
        {/* Vague basse */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 80" fill="none" className="w-full">
            <path d="M0,40 Q180,0 360,40 Q540,80 720,40 Q900,0 1080,40 Q1260,80 1440,40 L1440,80 L0,80 Z"
              fill="rgba(255,255,255,0.08)" />
          </svg>
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-24 text-center">
          {/* Logo centré */}
          <div className="flex justify-center mb-6">
            <div className="flex flex-col items-center gap-3">
              <OmvsLogo size={72} />
              <div className="text-white/50 text-xs tracking-[0.25em] uppercase font-medium">
                Organisation pour la Mise en Valeur du fleuve Sénégal
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 px-4 py-1.5 rounded-full text-sm mb-5">
            <span className="w-2 h-2 bg-green-300 rounded-full animate-pulse" />
            Centre de Documentation et des Archives — CDA
          </div>

          <h1 className="text-4xl md:text-5xl font-black leading-tight mb-4 tracking-tight">
            La mémoire documentaire<br />
            <span className="text-white/80">du fleuve Sénégal</span>
          </h1>
          <p className="text-lg text-white/65 mb-10 max-w-2xl mx-auto leading-relaxed">
            Accédez à l'ensemble des documents, rapports, archives audiovisuelles
            et ressources de l'OMVS depuis 1972.
          </p>

          {/* Barre de recherche */}
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex gap-2">
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Rechercher un document, rapport, décision…"
                className="w-full pl-11 pr-4 py-3.5 rounded-xl text-gray-900 text-base focus:outline-none focus:ring-2 focus:ring-white/30 shadow-lg"
              />
            </div>
            <button type="submit"
              className="px-7 py-3.5 bg-white text-primary-600 font-bold rounded-xl hover:bg-white/90 transition-colors shadow-lg shrink-0">
              Rechercher
            </button>
          </form>

          {/* Liens rapides sous la search */}
          <div className="flex items-center justify-center gap-3 mt-5 flex-wrap">
            {['Rapport hydrologique', 'Décision du Conseil', 'Projet PGIRE', 'Convention'].map(term => (
              <button key={term} onClick={() => { setQ(term); router.push(`/catalogue?q=${encodeURIComponent(term)}`); }}
                className="text-xs text-white/55 hover:text-white/90 transition-colors border border-white/15 hover:border-white/35 px-3 py-1 rounded-full">
                {term}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── STATS ──────────────────────────────────────────────────────────── */}
      <section className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-gray-100">
          {[
            { value: '13 550', label: 'Documents archivés',     sub: 'depuis 1972' },
            { value: collections.length || '4', label: 'Collections thématiques', sub: 'audiovisuelles & docs' },
            { value: '4',      label: 'Pays membres',           sub: 'SN · ML · MR · GN' },
            { value: '1972',   label: 'Année de création',      sub: 'Organisation fondée' },
          ].map(({ value, label, sub }) => (
            <div key={label} className="text-center px-4">
              <div className="text-2xl font-black text-primary-600">{value}</div>
              <div className="text-sm font-semibold text-gray-700 mt-0.5">{label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── COLLECTIONS ────────────────────────────────────────────────────── */}
      {collections.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 py-14">
          <div className="flex items-end justify-between mb-7">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Collections digitales</h2>
              <p className="text-sm text-gray-500 mt-0.5">Archives audiovisuelles et photographiques</p>
            </div>
            <Link href="/collections" className="flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors">
              Tout voir <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {collections.slice(0, 4).map(col => {
              const ti     = TYPE_ICONS[col.type || ''];
              const Icon   = ti?.Icon || Folder;
              const accent = col.couleur || ti?.color || '#1a6b3a';
              return (
                <Link key={col.slug} href={`/collections/${col.slug}`}
                  className="group bg-white rounded-2xl border border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all overflow-hidden">
                  <div className="h-32 relative overflow-hidden flex items-center justify-center"
                    style={{ background: `linear-gradient(145deg, ${accent}15, ${accent}28)` }}>
                    {col.has_cover ? (
                      <img src={`${API_BASE}/collections/${col.slug}/cover`} alt={col.nom}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    ) : (
                      <Icon size={40} strokeWidth={1.2} style={{ color: accent, opacity: 0.45 }} />
                    )}
                    <span className="absolute bottom-2 right-2 text-xs font-semibold bg-black/55 text-white px-2 py-0.5 rounded-full">
                      {col.item_count} élément{col.item_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="p-3 border-t-2" style={{ borderColor: `${accent}50` }}>
                    <p className="font-semibold text-gray-900 text-sm truncate group-hover:text-primary-600 transition-colors">
                      {col.nom}
                    </p>
                    {col.description && (
                      <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{col.description}</p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── DOMAINES D'ACTIVITÉ ─────────────────────────────────────────────── */}
      <section className="bg-white border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-14">
          <div className="text-center mb-10">
            <h2 className="text-xl font-bold text-gray-900">Domaines documentaires</h2>
            <p className="text-sm text-gray-500 mt-1.5">
              Les grands axes de la documentation OMVS
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              { Icon: Droplets, label: 'Hydrologie',    desc: 'Gestion des eaux du fleuve Sénégal et ses affluents',   color: '#0ea5e9', bg: '#f0f9ff' },
              { Icon: Zap,      label: 'Énergie',        desc: 'Barrages, production hydroélectrique et distribution',  color: '#f59e0b', bg: '#fffbeb' },
              { Icon: Anchor,   label: 'Navigation',    desc: 'Voies navigables, ports et infrastructures fluviales',  color: '#6366f1', bg: '#eef2ff' },
              { Icon: Wheat,    label: 'Agriculture',   desc: 'Irrigation, aménagements agricoles et alimentation',    color: '#16a34a', bg: '#f0fdf4' },
              { Icon: Trees,    label: 'Environnement', desc: 'Biodiversité, gestion durable et impact climatique',    color: '#059669', bg: '#ecfdf5' },
              { Icon: Scale,    label: 'Gouvernance',   desc: 'Conventions, décisions institutionnelles et traités',   color: '#dc2626', bg: '#fef2f2' },
            ].map(({ Icon, label, desc, color, bg }) => (
              <Link key={label} href={`/catalogue?q=${encodeURIComponent(label)}`}
                className="group flex items-start gap-3.5 p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: bg }}>
                  <Icon size={19} style={{ color }} />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 text-sm group-hover:text-primary-600 transition-colors flex items-center gap-1">
                    {label}
                    <ChevronRight size={13} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5 leading-snug">{desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── QUE SOUHAITEZ-VOUS FAIRE ────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-6 py-14">
        <h2 className="text-xl font-bold text-gray-900 text-center mb-8">
          Que souhaitez-vous faire ?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: BookOpen,
              title: 'Parcourir le catalogue',
              desc: 'Explorez les 13 550 documents, rapports et décisions de l\'OMVS avec des filtres avancés.',
              href: '/catalogue',
              cta: 'Accéder au catalogue',
              color: 'text-primary-600',
              bg: 'bg-primary-50',
              border: 'border-primary-100',
            },
            {
              icon: Download,
              title: 'Télécharger des documents',
              desc: 'Accédez aux PDF des rapports hydrologiques, décisions et publications officielles.',
              href: '/catalogue',
              cta: 'Voir les documents',
              color: 'text-accent',
              bg: 'bg-accent-light',
              border: 'border-accent/20',
            },
            {
              icon: MessageSquare,
              title: 'Chatbot documentaire',
              desc: 'Posez vos questions sur le fleuve Sénégal et les projets OMVS à notre assistant IA.',
              href: '/login',
              cta: 'Se connecter',
              color: 'text-green-600',
              bg: 'bg-green-50',
              border: 'border-green-100',
            },
          ].map(({ icon: Icon, title, desc, href, cta, color, bg, border }) => (
            <Link key={title} href={href}
              className={`card p-6 hover:shadow-lg transition-shadow group flex flex-col border-2 ${border}`}>
              <div className={`w-12 h-12 ${bg} rounded-2xl flex items-center justify-center mb-4`}>
                <Icon size={22} className={color} />
              </div>
              <h3 className="font-bold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
                {title}
              </h3>
              <p className="text-sm text-gray-500 flex-1 leading-relaxed">{desc}</p>
              <div className={`flex items-center gap-1.5 mt-5 text-sm font-semibold ${color}`}>
                {cta} <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── PAYS MEMBRES ────────────────────────────────────────────────────── */}
      <section className="text-white" style={{ background: 'linear-gradient(135deg, #5aaa1e 0%, #3d8c14 60%, #2d7010 100%)' }}>
        <div className="max-w-7xl mx-auto px-6 py-14">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="text-white/50 text-xs font-bold uppercase tracking-widest mb-3">À propos de l'OMVS</div>
              <h2 className="text-2xl font-black mb-4 leading-snug">
                Une organisation au service de 4 nations et de 40 millions d'habitants
              </h2>
              <p className="text-white/70 text-sm leading-relaxed mb-6">
                Créée en 1972, l'Organisation pour la Mise en Valeur du fleuve Sénégal coordonne
                le développement des ressources du bassin du fleuve Sénégal — 1 800 km de voies
                navigables, 3 barrages majeurs et des millions d'hectares irrigables.
              </p>
              <Link href="/catalogue"
                className="inline-flex items-center gap-2 bg-white text-primary-600 font-bold text-sm px-5 py-2.5 rounded-xl hover:bg-white/90 transition-colors">
                Explorer les archives <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { flag: '🇸🇳', name: 'Sénégal',   capital: 'Dakar',      pop: '18M hab.' },
                { flag: '🇲🇱', name: 'Mali',       capital: 'Bamako',     pop: '22M hab.' },
                { flag: '🇲🇷', name: 'Mauritanie', capital: 'Nouakchott', pop: '4.5M hab.' },
                { flag: '🇬🇳', name: 'Guinée',     capital: 'Conakry',    pop: '13M hab.' },
              ].map(({ flag, name, capital, pop }) => (
                <div key={name}
                  className="bg-white/10 border border-white/15 rounded-2xl p-4 flex items-center gap-3 hover:bg-white/15 transition-colors cursor-default">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-white/10 text-3xl leading-none">
                    {flag}
                  </div>
                  <div>
                    <p className="font-bold text-white text-sm">{name}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <MapPin size={10} className="text-white/40" />
                      <span className="text-xs text-white/55">{capital}</span>
                    </div>
                    <span className="text-xs text-white/35">{pop}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CHIFFRES CLÉS ───────────────────────────────────────────────────── */}
      <section className="text-white" style={{ backgroundColor: '#1a56b0' }}>
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { value: '1 800 km', label: 'Voies navigables',    Icon: Anchor },
            { value: '3',        label: 'Barrages majeurs',    Icon: Droplets },
            { value: '800 MW',   label: 'Capacité installée',  Icon: Zap },
            { value: '375 000',  label: 'Ha irrigables',       Icon: Wheat },
          ].map(({ value, label, Icon }) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <Icon size={22} className="text-white/30" />
              <div className="text-2xl font-black text-white">{value}</div>
              <div className="text-xs text-white/50 font-medium">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer className="bg-white border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Logo + desc */}
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-3">
                <OmvsLogo size={40} />
                <div>
                  <div className="font-black text-gray-900 text-base">OMVS</div>
                  <div className="text-xs text-gray-400">Plateforme Documentaire Unifiée</div>
                </div>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed max-w-xs">
                Centre de Documentation et des Archives de l'Organisation pour la Mise
                en Valeur du fleuve Sénégal.
              </p>
            </div>

            {/* Navigation */}
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Navigation</h3>
              <ul className="flex flex-col gap-2">
                {[
                  { label: 'Accueil',     href: '/' },
                  { label: 'Catalogue',   href: '/catalogue' },
                  { label: 'Collections', href: '/collections' },
                ].map(({ label, href }) => (
                  <li key={href}>
                    <Link href={href} className="text-sm text-gray-500 hover:text-primary-600 transition-colors flex items-center gap-1.5">
                      <ChevronRight size={12} className="text-gray-300" />{label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Ressources */}
            <div>
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Ressources</h3>
              <ul className="flex flex-col gap-2">
                {[
                  { label: 'Administration', href: '/login' },
                  { label: 'Documentation',  href: '/catalogue' },
                  { label: 'Collections',    href: '/collections' },
                ].map(({ label, href }) => (
                  <li key={label}>
                    <Link href={href} className="text-sm text-gray-500 hover:text-primary-600 transition-colors flex items-center gap-1.5">
                      <ChevronRight size={12} className="text-gray-300" />{label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-6 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-gray-400">
            <span>Plateforme Documentaire Unifiée — OMVS © 2026. Tous droits réservés.</span>
            <div className="flex items-center gap-2">
              <Globe size={12} />
              <span>Sénégal · Mali · Mauritanie · Guinée</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
