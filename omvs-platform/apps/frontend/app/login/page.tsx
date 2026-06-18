'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { Eye, EyeOff, LogIn, FileText, Grid, MessageSquare } from 'lucide-react';
import Link from 'next/link';

const schema = z.object({
  email: z.string().email('Adresse e-mail invalide'),
  password: z.string().min(6, 'Mot de passe trop court'),
});
type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const [showPwd, setShowPwd]   = useState(false);
  const [apiError, setApiError] = useState('');

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setApiError('');
    try {
      await login(data.email, data.password);
    } catch (err: any) {
      setApiError(err?.response?.data?.message || 'Identifiants invalides');
    }
  };

  const fillDemo = (role: 'admin' | 'doc') => {
    if (role === 'admin') {
      setValue('email', 'admin@omvs.org');
      setValue('password', 'admin123');
    } else {
      setValue('email', 'doc@omvs.org');
      setValue('password', 'doc123');
    }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">

      {/* ── PANNEAU GAUCHE : Branding ── */}
      <div className="hidden md:flex flex-col justify-between bg-primary-600 px-12 py-16 relative overflow-hidden">
        {/* Motif fond */}
        <div className="absolute inset-0 opacity-[0.06]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
        <div className="relative w-full max-w-sm mx-auto flex flex-col h-full justify-center">
          {/* Logo réel */}
          <div className="flex items-center gap-4 mb-8">
            <img src="/logo-omvs.jpg" alt="Logo OMVS" width={72} height={72} style={{ objectFit: 'contain' }} className="shrink-0" />
            <div>
              <div className="text-white font-black text-xl leading-tight">OMVS</div>
              <div className="text-white/55 text-xs leading-snug mt-0.5">Plateforme<br />Documentaire Unifiée</div>
            </div>
          </div>

          <p className="text-white/60 text-xs font-bold tracking-widest uppercase mb-2">
            Organisation pour la Mise en Valeur
          </p>
          <h1 className="text-white text-3xl font-black leading-tight mb-4">
            La Mémoire du<br />Fleuve Sénégal
          </h1>
          <p className="text-white/75 text-sm leading-relaxed mb-10">
            Plateforme unifiée du Centre de Documentation et des Archives de l'OMVS —
            4 pays membres : Sénégal, Mali, Mauritanie, Guinée.
          </p>

          {/* Stats */}
          <div className="flex flex-col gap-4 mb-12">
            {[
              { icon: FileText,      label: 'Documents indexés',     value: '13 550' },
              { icon: Grid,          label: 'Collections patrimoniales', value: '17' },
              { icon: MessageSquare, label: 'Chatbot IA',            value: 'RAG · Claude' },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4">
                <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center shrink-0">
                  <Icon size={18} className="text-white/90" />
                </div>
                <div>
                  <div className="text-white font-bold text-lg leading-none">{value}</div>
                  <div className="text-white/60 text-xs mt-0.5">{label}</div>
                </div>
              </div>
            ))}
          </div>

          <Link href="/" className="text-white/50 text-sm hover:text-white/90 transition-colors flex items-center gap-2">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M5 12l7-7M5 12l7 7"/>
            </svg>
            Retour au portail public
          </Link>
        </div>

        {/* Pays membres */}
        <div className="relative flex items-center gap-2 mt-8">
          {['🇸🇳', '🇲🇱', '🇲🇷', '🇬🇳'].map(flag => (
            <span key={flag} className="text-2xl">{flag}</span>
          ))}
          <span className="text-white/35 text-xs ml-2">4 pays membres</span>
        </div>
      </div>

      {/* ── PANNEAU DROIT : Formulaire ── */}
      <div className="flex items-center justify-center bg-white px-8 py-12 overflow-y-auto">
        <div className="w-full max-w-md">

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Connexion</h2>
            <p className="text-gray-500 text-sm mt-1">Accédez à votre espace documentaire sécurisé</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">

            {/* Email */}
            <div>
              <label className="form-label" htmlFor="email">Adresse e-mail</label>
              <input
                id="email"
                type="email"
                className="form-input"
                placeholder="vous@omvs.org"
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Mot de passe */}
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="form-label mb-0" htmlFor="password">Mot de passe</label>
                <button type="button" className="text-xs text-accent hover:underline font-medium">
                  Mot de passe oublié ?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPwd ? 'text' : 'password'}
                  className="form-input pr-11"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            {/* Se souvenir */}
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-primary-600 rounded" />
              <span className="text-sm text-gray-600">Se souvenir de moi pendant 7 jours</span>
            </label>

            {/* Erreur API */}
            {apiError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                {apiError}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary flex items-center justify-center gap-2 w-full py-3 text-base disabled:opacity-60"
            >
              {isSubmitting ? (
                <><span className="spinner" /> Connexion en cours...</>
              ) : (
                <><LogIn size={16} /> Se connecter</>
              )}
            </button>

            {/* Séparateur */}
            <div className="flex items-center gap-3 text-xs text-gray-400 my-1">
              <span className="flex-1 h-px bg-gray-200" />
              accès rapide démo
              <span className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Boutons démo */}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => fillDemo('admin')} className="btn-outline flex items-center justify-center gap-2 text-sm">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                Admin
              </button>
              <button type="button" onClick={() => fillDemo('doc')} className="btn-outline flex items-center justify-center gap-2 text-sm">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
                </svg>
                Documentaliste
              </button>
            </div>
          </form>

          {/* Comptes démo */}
          <div className="mt-6 bg-gray-50 border border-gray-200 rounded-xl p-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
              Comptes de démonstration
            </p>
            <div className="flex flex-col gap-2">
              {[
                { email: 'admin@omvs.org', pwd: 'admin123' },
                { email: 'doc@omvs.org',   pwd: 'doc123' },
              ].map(({ email, pwd }) => (
                <div key={email} className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">{email}</span>
                  <code className="text-gray-400 bg-gray-200 px-2 py-0.5 rounded text-xs">{pwd}</code>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
