'use client';

import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/layout/header';
import { FileText, MessageSquare, Download, Clock } from 'lucide-react';

export default function DocumentalisteDashboard() {
  const { user } = useAuth();

  return (
    <>
      <Header
        title="Mon espace"
        subtitle={`Bienvenue, ${user?.firstName ?? user?.email}`}
      />

      <div className="p-6 flex flex-col gap-6">

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { label: 'Mes documents',   value: '248',  icon: FileText,      color: 'text-primary-600',  bg: 'bg-primary-light' },
            { label: 'Questions posées',value: '34',   icon: MessageSquare, color: 'text-accent',        bg: 'bg-accent-light' },
            { label: 'Téléchargements', value: '127',  icon: Download,      color: 'text-green-600',    bg: 'bg-green-50' },
            { label: 'Dernière activité',value: 'Aujourd\'hui', icon: Clock, color: 'text-amber-600',   bg: 'bg-amber-50' },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className="card p-5">
              <div className={`w-10 h-10 ${bg} rounded-lg flex items-center justify-center mb-4`}>
                <Icon size={19} className={color} />
              </div>
              <div className="text-2xl font-bold text-gray-900">{value}</div>
              <div className="text-sm text-gray-500 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Accès rapide</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Catalogue documentaire',     href: '/catalogue' },
              { label: 'Collections digitales',       href: '/collections' },
              { label: 'Chatbot IA documentaire',     href: '/dashboard/chatbot' },
              { label: 'Mes documents uploadés',      href: '/admin/documents' },
            ].map(({ label, href }) => (
              <a
                key={label}
                href={href}
                className="flex items-center gap-2 px-4 py-3 bg-gray-50 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-primary-light hover:border-primary-600/20 hover:text-primary-600 transition-colors"
              >
                <FileText size={14} />
                {label}
              </a>
            ))}
          </div>
        </div>

      </div>
    </>
  );
}
