'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, FileText, Grid, MessageSquare, Users,
  Settings, BookOpen, Database, LogOut, HardDrive, Search,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  roles: string[];
}

const navItems: NavItem[] = [
  // Admin
  { href: '/admin/dashboard',  label: 'Tableau de bord', icon: LayoutDashboard, roles: ['ADMIN'] },
  { href: '/catalogue',        label: 'Catalogue',        icon: Search,          roles: ['ADMIN', 'DOCUMENTALISTE', 'VISITEUR'] },
  { href: '/admin/documents',  label: 'Documents',        icon: FileText,        roles: ['ADMIN', 'DOCUMENTALISTE'] },
  { href: '/admin/collections',label: 'Collections',      icon: Grid,            roles: ['ADMIN', 'DOCUMENTALISTE'] },
  { href: '/admin/users',      label: 'Utilisateurs',     icon: Users,           roles: ['ADMIN'] },
  { href: '/admin/migration',  label: 'Migration WP',     icon: Database,        roles: ['ADMIN'] },
  { href: '/admin/audit',      label: 'Journal d\'audit', icon: BookOpen,        roles: ['ADMIN'] },
  { href: '/admin/system',     label: 'Système',          icon: HardDrive,       roles: ['ADMIN'] },
  { href: '/admin/settings',   label: 'Paramètres',       icon: Settings,        roles: ['ADMIN'] },
  // Documentaliste
  { href: '/dashboard',        label: 'Mon espace',       icon: LayoutDashboard, roles: ['DOCUMENTALISTE'] },
  { href: '/dashboard/chatbot',label: 'Chatbot IA',       icon: MessageSquare,   roles: ['DOCUMENTALISTE'] },
  // Visiteur
  { href: '/dashboard',        label: 'Mon espace',       icon: LayoutDashboard, roles: ['VISITEUR'] },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const filtered = navItems.filter((item) =>
    user && item.roles.includes(user.role),
  );

  return (
    <aside className="w-64 min-h-screen bg-primary-600 flex flex-col shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <img src="/logo-omvs.jpg" alt="Logo OMVS" width={24} height={24} style={{ objectFit: 'contain', borderRadius: 5 }} />
          <div>
            <div className="text-white font-bold text-sm leading-none">OMVS</div>
            <div className="text-white/50 text-xs mt-0.5">Documentaire Unifiée</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
        {filtered.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn('sidebar-link', isActive && 'active')}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User + logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 mb-1">
          <div className="w-8 h-8 bg-white/15 rounded-full flex items-center justify-center shrink-0">
            <span className="text-white text-xs font-bold">
              {user?.firstName?.[0] ?? user?.email[0].toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-sm font-medium truncate">
              {user?.firstName ? `${user.firstName} ${user.lastName ?? ''}`.trim() : user?.email}
            </div>
            <div className="text-white/50 text-xs">{user?.role}</div>
          </div>
        </div>
        <button
          onClick={logout}
          className="sidebar-link w-full text-left text-white/60 hover:text-white"
        >
          <LogOut size={16} />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  );
}
