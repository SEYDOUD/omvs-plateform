'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/layout/header';
import {
  FileText, Eye, Download, MessageSquare, TrendingUp, Users,
  Database, Activity, FolderOpen, ArrowRight, Bot,
  BarChart2, CheckCircle,
} from 'lucide-react';

const kpis = [
  { label: 'Documents',       value: '13 550', delta: '+127 ce mois',         icon: FileText,     color: 'text-primary-600',  bg: 'bg-primary-light',  trend: '+0.9%' },
  { label: 'Vues totales',    value: '48 291', delta: '+12% vs mois dernier', icon: Eye,          color: 'text-accent',        bg: 'bg-accent-light',   trend: '+12%' },
  { label: 'Téléchargements', value: '6 834',  delta: '+8% vs mois dernier',  icon: Download,     color: 'text-green-600',     bg: 'bg-green-50',       trend: '+8%' },
  { label: 'Questions IA',    value: '1 247',  delta: '+34% vs mois dernier', icon: MessageSquare, color: 'text-amber-600',    bg: 'bg-amber-50',       trend: '+34%' },
];

const quickLinks = [
  { icon: FolderOpen,  label: 'Collections',    sub: '17 collections',         href: '/admin/collections', color: 'text-primary-600', bg: 'bg-primary-50',  border: 'border-primary-100' },
  { icon: FileText,    label: 'Documents',       sub: 'Catalogue complet',      href: '/catalogue',         color: 'text-accent',      bg: 'bg-accent-light', border: 'border-accent/20' },
  { icon: Database,    label: 'Migration',       sub: 'Importer des données',   href: '/admin/migration',   color: 'text-green-600',   bg: 'bg-green-50',    border: 'border-green-100' },
  { icon: Users,       label: 'Utilisateurs',    sub: '3 comptes actifs',       href: '/admin/users',       color: 'text-purple-600',  bg: 'bg-purple-50',   border: 'border-purple-100' },
  { icon: Bot,         label: 'Chatbot IA',      sub: 'RAG · Claude',           href: '/chatbot',           color: 'text-amber-600',   bg: 'bg-amber-50',    border: 'border-amber-100' },
  { icon: BarChart2,   label: 'Statistiques',    sub: 'Rapports & export',      href: '/admin/stats',       color: 'text-rose-600',    bg: 'bg-rose-50',     border: 'border-rose-100' },
];

const recentActivity = [
  { action: 'Document ajouté',  detail: 'Rapport hydrologique 2024', time: 'il y a 5 min',  icon: FileText,     color: 'text-primary-600', badge: 'success' },
  { action: 'Utilisateur créé', detail: 'marie.diallo@omvs.org',     time: 'il y a 23 min', icon: Users,        color: 'text-accent',      badge: 'info' },
  { action: 'Migration lancée', detail: '127 documents importés',    time: 'il y a 1h',     icon: Database,     color: 'text-green-600',   badge: 'success' },
  { action: 'Question IA',      detail: '"Débit du fleuve 2023"',    time: 'il y a 2h',     icon: MessageSquare,color: 'text-amber-600',   badge: 'info' },
  { action: 'Export CSV',       detail: "Journal d'audit — juin",    time: 'il y a 3h',     icon: Download,     color: 'text-gray-500',    badge: 'neutral' },
];

const systemStatus = [
  { label: 'API NestJS',         ok: true },
  { label: 'MongoDB',            ok: true },
  { label: 'Elasticsearch',      ok: true },
  { label: 'MinIO',              ok: true },
  { label: 'Qdrant (vecteurs)',  ok: true },
  { label: 'Chatbot RAG',        ok: true },
];

export default function AdminDashboard() {
  const { user } = useAuth();

  return (
    <>
      <Header
        title="Tableau de bord"
        subtitle={`Bienvenue, ${user?.firstName ?? user?.email} — vue d'ensemble de la plateforme`}
      />

      <div className="p-6 flex flex-col gap-6">

        {/* KPIs */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {kpis.map(({ label, value, delta, icon: Icon, color, bg, trend }) => (
            <div key={label} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center`}>
                  <Icon size={19} className={color} />
                </div>
                <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <TrendingUp size={10} />
                  {trend}
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-900">{value}</div>
              <div className="text-sm text-gray-500 mt-0.5">{label}</div>
              <div className="text-xs text-gray-400 mt-1.5">{delta}</div>
            </div>
          ))}
        </div>

        {/* Accès rapides */}
        <div>
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Accès rapides</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {quickLinks.map(({ icon: Icon, label, sub, href, color, bg, border }) => (
              <Link key={label} href={href}
                className={`card p-4 flex flex-col items-center text-center gap-2 hover:shadow-md transition-all group border-2 ${border}`}>
                <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center`}>
                  <Icon size={19} className={color} />
                </div>
                <div>
                  <div className="text-sm font-semibold text-gray-800 group-hover:text-primary-600 transition-colors">{label}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{sub}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Graphique + activité + état système */}
        <div className="grid xl:grid-cols-3 gap-6">

          {/* Graphique */}
          <div className="xl:col-span-2 card p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Activity size={16} className="text-primary-600" />
                  Activité — 30 derniers jours
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">Vues · Téléchargements · Questions IA</p>
              </div>
              <select className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 text-gray-600 bg-white">
                <option>30 jours</option>
                <option>7 jours</option>
                <option>90 jours</option>
              </select>
            </div>
            <div className="h-48 flex items-end gap-1 pb-2">
              {Array.from({ length: 30 }, (_, i) => {
                const h  = 20 + Math.floor(Math.sin(i * 0.7) * 25 + Math.cos(i * 0.3) * 20 + 45);
                const h2 = 10 + Math.floor(Math.sin(i * 0.5 + 1) * 15 + 20);
                return (
                  <div key={i} className="flex-1 flex flex-col gap-0.5 items-center justify-end h-full">
                    <div className="w-full rounded-t-sm bg-accent/30 hover:bg-accent/60 transition-colors cursor-pointer" style={{ height: `${h2}%` }} />
                    <div className="w-full rounded-t-sm bg-primary-600/40 hover:bg-primary-600 transition-colors cursor-pointer" style={{ height: `${h}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="flex gap-4 mt-3 pt-3 border-t border-gray-100">
              {[
                { color: 'bg-primary-600', label: 'Vues' },
                { color: 'bg-accent',      label: 'Téléchargements' },
                { color: 'bg-amber-400',   label: 'Questions IA' },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className={`w-2.5 h-2.5 rounded-sm ${color}`} />
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Colonne droite : activité + état système */}
          <div className="flex flex-col gap-4">
            {/* Activité récente */}
            <div className="card p-5 flex-1">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900 text-sm">Activité récente</h3>
                <Link href="/admin/logs" className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                  Tout voir <ArrowRight size={11} />
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                {recentActivity.map(({ action, detail, time, icon: Icon, color }, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                      <Icon size={13} className={color} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-gray-800">{action}</div>
                      <div className="text-xs text-gray-400 truncate">{detail}</div>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{time}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* État des services */}
            <div className="card p-5">
              <h3 className="font-semibold text-gray-900 text-sm mb-3">État des services</h3>
              <div className="flex flex-col gap-2">
                {systemStatus.map(({ label, ok }) => (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-xs text-gray-600">{label}</span>
                    <span className={`flex items-center gap-1 text-xs font-medium ${ok ? 'text-green-600' : 'text-red-500'}`}>
                      <CheckCircle size={12} />
                      {ok ? 'Actif' : 'Erreur'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Stats rapides bas de page */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Collections actives',          value: '17',    sub: 'patrimoniales',   color: 'text-primary-600' },
            { label: 'Utilisateurs actifs',           value: '3',     sub: 'dont 1 admin',    color: 'text-accent' },
            { label: 'Services opérationnels',        value: '6/6',   sub: 'tous actifs',     color: 'text-green-600' },
          ].map(({ label, value, sub, color }) => (
            <div key={label} className="card px-5 py-4 flex items-center gap-4">
              <div className={`text-2xl font-black ${color}`}>{value}</div>
              <div>
                <div className="text-sm text-gray-700 font-semibold">{label}</div>
                <div className="text-xs text-gray-400">{sub}</div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </>
  );
}
