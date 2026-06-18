'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { Search, LogIn, LayoutDashboard, LogOut } from 'lucide-react';
import { useState } from 'react';

export function PublicNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuth();
  const [q, setQ] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/catalogue?q=${encodeURIComponent(q.trim())}`);
    else router.push('/catalogue');
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/');

  return (
    <header className="bg-primary-600 shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-6">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <img src="/logo-omvs.jpg" alt="Logo OMVS" width={36} height={36} style={{ objectFit: 'contain' }} />
          <div className="hidden sm:block">
            <div className="text-white font-black text-sm leading-none tracking-wide">OMVS</div>
            <div className="text-white/55 text-xs">Documentaire Unifiée</div>
          </div>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          <Link
            href="/"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              pathname === '/' ? 'bg-white/20 text-white' : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            Accueil
          </Link>
          <Link
            href="/catalogue"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              isActive('/catalogue') ? 'bg-white/20 text-white' : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            Catalogue
          </Link>
          <Link
            href="/collections"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              isActive('/collections') ? 'bg-white/20 text-white' : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            Collections
          </Link>
        </nav>

        {/* Barre de recherche rapide */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Rechercher un document…"
              className="w-full pl-9 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-sm text-white placeholder:text-white/40 focus:outline-none focus:bg-white/20 focus:border-white/40 transition-colors"
            />
          </div>
        </form>

        {/* Droite : connexion ou user */}
        <div className="ml-auto shrink-0">
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              {(user?.role === 'ADMIN' || user?.role === 'DOCUMENTALISTE') && (
                <Link
                  href="/admin/dashboard"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <LayoutDashboard size={14} />
                  <span className="hidden sm:inline">Administration</span>
                </Link>
              )}
              <button
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-1.5 text-white/70 hover:text-white text-sm rounded-lg transition-colors"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 px-4 py-1.5 bg-white text-primary-600 text-sm font-semibold rounded-lg hover:bg-white/90 transition-colors"
            >
              <LogIn size={14} />
              Connexion
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
