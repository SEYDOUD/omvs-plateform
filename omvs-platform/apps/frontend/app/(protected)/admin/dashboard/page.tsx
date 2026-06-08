'use client';

import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/layout/header';
import { FileText, Eye, Download, MessageSquare, TrendingUp, Users, Database, Activity } from 'lucide-react';

const kpis = [
  { label: 'Documents',       value: '13 550', delta: '+127 ce mois',  icon: FileText,     color: 'text-primary-600',  bg: 'bg-primary-light' },
  { label: 'Vues totales',    value: '48 291', delta: '+12% vs mois dernier', icon: Eye,  color: 'text-accent',        bg: 'bg-accent-light' },
  { label: 'Téléchargements', value: '6 834',  delta: '+8% vs mois dernier', icon: Download, color: 'text-green-600', bg: 'bg-green-50' },
  { label: 'Questions IA',    value: '1 247',  delta: '+34% vs mois dernier', icon: MessageSquare, color: 'text-amber-600', bg: 'bg-amber-50' },
];

const recentActivity = [
  { action: 'Document ajouté', detail: 'Rapport hydrologique 2024', time: 'il y a 5 min',  icon: FileText, color: 'text-primary-600' },
  { action: 'Utilisateur créé', detail: 'marie.diallo@omvs.org',    time: 'il y a 23 min', icon: Users,    color: 'text-accent' },
  { action: 'Migration lancée', detail: '127 documents importés',   time: 'il y a 1h',     icon: Database, color: 'text-green-600' },
  { action: 'Question IA',     detail: '"Débit du fleuve 2023"',    time: 'il y a 2h',     icon: MessageSquare, color: 'text-amber-600' },
  { action: 'Export CSV',      detail: 'Journal d\'audit — juin',   time: 'il y a 3h',     icon: Download, color: 'text-gray-500' },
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
          {kpis.map(({ label, value, delta, icon: Icon, color, bg }) => (
            <div key={label} className="card p-5">
              <div className="flex items-start justify-between mb-4">
                <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center`}>
                  <Icon size={19} className={color} />
                </div>
                <TrendingUp size={14} className="text-green-500 mt-1" />
              </div>
              <div className="text-2xl font-bold text-gray-900">{value}</div>
              <div className="text-sm text-gray-500 mt-0.5">{label}</div>
              <div className="text-xs text-green-600 font-medium mt-2">{delta}</div>
            </div>
          ))}
        </div>

        {/* Graphique placeholder + activité */}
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
            {/* Barres placeholder */}
            <div className="h-48 flex items-end gap-1.5 pb-2">
              {Array.from({ length: 30 }, (_, i) => {
                const h = 20 + Math.floor(Math.random() * 70);
                return (
                  <div key={i} className="flex-1 flex flex-col gap-0.5 items-center">
                    <div
                      className="w-full rounded-sm bg-primary-light hover:bg-primary-600 transition-colors cursor-pointer"
                      style={{ height: `${h}%` }}
                    />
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

          {/* Activité récente */}
          <div className="card p-5">
            <h3 className="font-semibold text-gray-900 mb-4">Activité récente</h3>
            <div className="flex flex-col gap-4">
              {recentActivity.map(({ action, detail, time, icon: Icon, color }, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className={`w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 mt-0.5`}>
                    <Icon size={13} className={color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800">{action}</div>
                    <div className="text-xs text-gray-400 truncate">{detail}</div>
                  </div>
                  <span className="text-xs text-gray-400 whitespace-nowrap">{time}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Stats rapides */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Collections actives',     value: '17',  sub: 'patrimoniales' },
            { label: 'Utilisateurs actifs',      value: '3',   sub: 'dont 1 admin' },
            { label: 'Services Docker opérationnels', value: '18/18', sub: 'tous actifs' },
          ].map(({ label, value, sub }) => (
            <div key={label} className="card px-5 py-4 flex items-center gap-4">
              <div>
                <div className="text-xl font-bold text-gray-900">{value}</div>
                <div className="text-sm text-gray-600 font-medium">{label}</div>
                <div className="text-xs text-gray-400">{sub}</div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </>
  );
}
