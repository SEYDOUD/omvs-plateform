'use client';

import { useAuth } from '@/hooks/use-auth';
import { Bell, Search } from 'lucide-react';

interface HeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function Header({ title, subtitle, action }: HeaderProps) {
  const { user } = useAuth();

  const roleBadge: Record<string, { label: string; class: string }> = {
    ADMIN:           { label: 'Administrateur',  class: 'bg-primary-light text-primary-600 border-primary-200' },
    DOCUMENTALISTE:  { label: 'Documentaliste',  class: 'bg-accent-light text-accent border-blue-200' },
    VISITEUR:        { label: 'Visiteur',        class: 'bg-gray-100 text-gray-600 border-gray-200' },
  };

  const badge = user ? roleBadge[user.role] : null;

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <div>
        <h1 className="text-lg font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {action && action}
        <button className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
          <Search size={17} />
        </button>
        <button className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors relative">
          <Bell size={17} />
        </button>
        {badge && (
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${badge.class}`}>
            {badge.label}
          </span>
        )}
      </div>
    </header>
  );
}
