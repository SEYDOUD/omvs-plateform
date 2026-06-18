'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Header } from '@/components/layout/header';
import Cookies from 'js-cookie';
import { api } from '@/lib/api';
import {
  Play, RefreshCw, FileText, Database, Search,
  HardDrive, Cpu, CheckCircle, XCircle, AlertCircle,
  Clock, Download, ChevronDown, ChevronUp,
  Upload, FileArchive, Trash2, X, FolderOpen, Minus, OctagonX,
} from 'lucide-react';

// ── Types ────────────────────────────────────────────────────────────────────

interface MigrationEvent {
  step: string;
  status: 'start' | 'progress' | 'done' | 'error' | 'skipped';
  message: string;
  count: number;
  total: number;
  percent: number;
  timestamp: string;
}

interface StepState {
  status: 'idle' | 'running' | 'done' | 'error' | 'skipped';
  message: string;
  percent: number;
}

interface MigrationReport {
  migration_date: string;
  status: 'success' | 'error';
  warnings: string[];
  summary: {
    documents_mongodb: number;
    documents_elasticsearch: number;
    chunks_qdrant: number;
    fichiers_minio: number;
    collections_digitales?: {
      collections: number;
      media_items: number;
      by_collection?: Record<string, number>;
    };
  };
  mongodb: { status: string; total: number; by_type?: Record<string, number>; by_source?: Record<string, number> };
  elasticsearch: { status: string; total: number };
  qdrant: { status: string; total_points: number };
  minio: { status: string; total_objects: number; total_size_mb: number };
}

interface DumpFileInfo {
  path: string;
  filename: string;
  size: number;
  exists: boolean;
}

interface DumpsState {
  collections: DumpFileInfo | null;
  cda: DumpFileInfo[];
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 Ko';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}

// ── Config étapes (base) ─────────────────────────────────────────────────────

const BASE_STEP_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  extract:          { label: 'Extraction WordPress',           icon: Database,    color: 'text-blue-500' },
  transform:        { label: 'Transformation',                 icon: RefreshCw,   color: 'text-purple-500' },
  load_mongodb:     { label: 'Chargement MongoDB',             icon: Database,    color: 'text-green-600' },
  migrate_media:    { label: 'Médias → MinIO',                 icon: HardDrive,   color: 'text-orange-500' },
  load_collections: { label: 'Chargement Collections Digitales', icon: FolderOpen, color: 'text-emerald-600' },
  index_es:         { label: 'Indexation Elasticsearch',       icon: Search,      color: 'text-yellow-600' },
  vectorize:        { label: 'Vectorisation Qdrant',           icon: Cpu,         color: 'text-pink-500' },
  validate:         { label: 'Validation & Rapport',           icon: CheckCircle, color: 'text-teal-500' },
  pipeline:         { label: 'Pipeline global',                icon: Play,        color: 'text-primary-600' },
};

const FULL_STEP_ORDER = ['extract', 'transform', 'load_mongodb', 'migrate_media', 'load_collections', 'index_es', 'vectorize', 'validate'];

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// ── Composant principal ──────────────────────────────────────────────────────

export default function MigrationPage() {
  const [pipelineStatus, setPipelineStatus] = useState<'idle' | 'running' | 'done' | 'error' | 'stopping'>('idle');
  const [steps, setSteps] = useState<Record<string, StepState>>({});
  const [logs, setLogs] = useState<MigrationEvent[]>([]);
  const [report, setReport] = useState<MigrationReport | null>(null);
  const [showLogs, setShowLogs] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [dumps, setDumps] = useState<DumpsState>({ collections: null, cda: [] });
  const [uploadingCollections, setUploadingCollections] = useState(false);
  const [uploadingCda, setUploadingCda] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const logsEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const collectionsInputRef = useRef<HTMLInputElement>(null);
  const cdaInputRef = useRef<HTMLInputElement>(null);

  // Charger le statut, le rapport et les dumps déjà uploadés au montage
  useEffect(() => {
    fetchStatus();
    fetchReport();
    fetchDumps();
  }, []);

  const fetchDumps = async () => {
    try {
      const { data } = await api.get('/admin/migration/dumps');
      setDumps({ collections: data.collections || null, cda: data.cda || [] });
    } catch { /* silently ignore */ }
  };

  const uploadCollectionsDump = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.gz')) {
      setUploadError('Seuls les fichiers .gz sont acceptés');
      return;
    }
    setUploadError('');
    setUploadingCollections(true);
    try {
      const fd = new FormData();
      fd.append('collections', file);
      await api.post('/admin/migration/upload-dump', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchDumps();
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || "Échec de l'upload");
    } finally {
      setUploadingCollections(false);
      if (collectionsInputRef.current) collectionsInputRef.current.value = '';
    }
  };

  const uploadCdaDumps = async (files: FileList) => {
    const list = Array.from(files);
    if (list.some(f => !f.name.toLowerCase().endsWith('.gz'))) {
      setUploadError('Seuls les fichiers .gz sont acceptés');
      return;
    }
    setUploadError('');
    setUploadingCda(true);
    try {
      const fd = new FormData();
      list.forEach(f => fd.append('cda', f));
      await api.post('/admin/migration/upload-dump', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await fetchDumps();
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || "Échec de l'upload");
    } finally {
      setUploadingCda(false);
      if (cdaInputRef.current) cdaInputRef.current.value = '';
    }
  };

  const clearDumps = async () => {
    await api.delete('/admin/migration/dumps').catch(() => {});
    setDumps({ collections: null, cda: [] });
  };

  // Auto-scroll logs
  useEffect(() => {
    if (showLogs) logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs, showLogs]);

  const fetchStatus = async () => {
    try {
      const { data } = await api.get('/admin/migration/status');
      const s = data.status as any;
      setPipelineStatus(s);
      if (s === 'running' || s === 'stopping') connectSSE();
    } catch { /* silently ignore */ }
  };

  const fetchReport = async () => {
    try {
      const { data } = await api.get('/admin/migration/report');
      if (!data.error) setReport(data);
    } catch { /* silently ignore */ }
  };

  const connectSSE = useCallback(() => {
    if (eventSourceRef.current) return;

    const controller = new AbortController();
    const token = Cookies.get('token') || '';

    fetch(`${API}/admin/migration/stream`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    }).then(async (res) => {
      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data:')) {
            const raw = line.slice(5).trim();
            if (!raw) continue;
            try {
              const event: MigrationEvent = JSON.parse(raw);
              handleEvent(event);
            } catch { /* invalid JSON */ }
          }
        }
      }
    }).catch(() => { /* connexion fermée */ });

    (eventSourceRef.current as any) = { controller };
  }, []);

  const disconnectSSE = () => {
    if (eventSourceRef.current) {
      (eventSourceRef.current as any).controller?.abort();
      eventSourceRef.current = null;
    }
  };

  const handleEvent = (event: MigrationEvent) => {
    setLogs((prev) => [...prev.slice(-500), event]);

    setSteps((prev) => ({
      ...prev,
      [event.step]: {
        status: event.status === 'done'     ? 'done'
              : event.status === 'error'    ? 'error'
              : event.status === 'skipped'  ? 'skipped'
              : event.status === 'start' || event.status === 'progress' ? 'running'
              : 'idle',
        message: event.message,
        percent: event.percent,
      },
    }));

    if (event.step === 'pipeline') {
      if (event.status === 'done') {
        setPipelineStatus('done');
        setIsStopping(false);
        disconnectSSE();
        setTimeout(() => fetchReport(), 1000);
      } else if (event.status === 'error') {
        setPipelineStatus('error');
        setIsStopping(false);
        disconnectSSE();
      }
    }
  };

  const startMigration = async () => {
    setIsStarting(true);
    setLogs([]);
    setSteps({});
    setReport(null);
    setIsStopping(false);
    setPipelineStatus('running');

    try {
      const { data } = await api.post('/admin/migration/start');
      if (data.ok) {
        connectSSE();
      } else {
        setPipelineStatus('error');
      }
    } catch {
      setPipelineStatus('error');
    } finally {
      setIsStarting(false);
    }
  };

  const stopMigration = async () => {
    setIsStopping(true);
    setPipelineStatus('stopping');
    try {
      await api.post('/admin/migration/stop');
    } catch { /* ignore */ }
    // isStopping reste true jusqu'à ce que le pipeline émette pipeline/error
  };

  const resetMigration = async () => {
    disconnectSSE();
    setLogs([]);
    setSteps({});
    setReport(null);
    setIsStopping(false);
    setPipelineStatus('idle');
    await api.delete('/admin/migration/reset').catch(() => {});
  };

  // ── Étapes dynamiques selon les dumps uploadés ──────────────────────────
  const hasCDA = dumps.cda.length > 0;
  const hasCD  = !!dumps.collections;

  // Config adaptée au contexte
  const stepConfig = useMemo(() => ({
    ...BASE_STEP_CONFIG,
    load_mongodb: {
      ...BASE_STEP_CONFIG.load_mongodb,
      // CDA seul → "Chargement Catalogue", CD ou les deux → "Chargement MongoDB"
      label: (hasCDA && !hasCD) ? 'Chargement Catalogue' : 'Chargement MongoDB',
    },
  }), [hasCDA, hasCD]);

  // Ordre des étapes : inclure load_collections seulement si CD présent
  // (ou si le pipeline a déjà émis un événement pour cette étape)
  const activeStepOrder = useMemo(() => {
    const hasCollectionsEvent = steps['load_collections'] != null;
    if (hasCD || hasCollectionsEvent) return FULL_STEP_ORDER;
    return FULL_STEP_ORDER.filter(s => s !== 'load_collections');
  }, [hasCD, steps]);

  // Description dynamique du pipeline
  const pipelineDesc = useMemo(() => {
    const parts = ['Extract', 'Transform'];
    parts.push(hasCDA && !hasCD ? 'Catalogue' : 'MongoDB');
    parts.push('MinIO');
    if (hasCD) parts.push('Collections');
    parts.push('ES', 'Qdrant', 'Validate');
    return parts.join(' → ');
  }, [hasCDA, hasCD]);

  // Calcul progression globale (skipped compte comme done)
  const doneSteps = activeStepOrder.filter(s =>
    steps[s]?.status === 'done' || steps[s]?.status === 'skipped',
  ).length;
  const globalPercent = Math.round((doneSteps / activeStepOrder.length) * 100);

  const isRunning  = pipelineStatus === 'running' || pipelineStatus === 'stopping';
  const isStopped  = pipelineStatus === 'stopping';
  const isDone     = pipelineStatus === 'done';
  const isError    = pipelineStatus === 'error';

  return (
    <>
      <Header
        title="Migration WordPress"
        subtitle="Import des documents Resoludoc + Collections Digitales"
      />

      <div className="p-6 flex flex-col gap-6">

        {/* ── Carte d'upload des dumps SQL .gz ──────────────────────────── */}
        <div className="card p-6">
          <div className="flex items-start justify-between mb-1">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FileArchive size={18} className="text-primary-600" />
                Fichiers sources (dumps SQL .gz)
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                En attendant les accès MySQL directs, importe les backups WordPress ici.
              </p>
            </div>
            {(dumps.collections || dumps.cda.length > 0) && (
              <button
                onClick={clearDumps}
                className="flex items-center gap-1.5 text-xs text-red-500 hover:text-red-600 font-medium"
              >
                <Trash2 size={13} />Tout retirer
              </button>
            )}
          </div>

          {uploadError && (
            <div className="mt-3 flex items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg">
              <span className="flex items-center gap-2"><AlertCircle size={14} />{uploadError}</span>
              <button onClick={() => setUploadError('')}><X size={14} /></button>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4 mt-4">

            {/* Collections Digitales */}
            <div className="border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <FolderOpen size={14} className="text-emerald-600" />
                <p className="text-sm font-semibold text-gray-800">Collections Digitales</p>
              </div>
              <p className="text-xs text-gray-400 mb-1">1 fichier .gz — backup complet attendu</p>
              <p className="text-xs text-emerald-600 mb-3">→ Alimente l'onglet Collections</p>

              {dumps.collections ? (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileArchive size={15} className="text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gray-800 truncate">{dumps.collections.filename}</p>
                      <p className="text-xs text-gray-400">{formatBytes(dumps.collections.size)}</p>
                    </div>
                  </div>
                  <CheckCircle size={15} className="text-emerald-600 shrink-0" />
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/30 rounded-lg py-5 cursor-pointer transition-colors">
                  {uploadingCollections ? (
                    <><span className="spinner" /><span className="text-xs text-gray-500">Envoi en cours...</span></>
                  ) : (
                    <>
                      <Upload size={18} className="text-gray-400" />
                      <span className="text-xs text-gray-500">Choisir le fichier .gz</span>
                    </>
                  )}
                  <input
                    ref={collectionsInputRef}
                    type="file"
                    accept=".gz"
                    className="hidden"
                    disabled={uploadingCollections}
                    onChange={(e) => e.target.files?.[0] && uploadCollectionsDump(e.target.files[0])}
                  />
                </label>
              )}
            </div>

            {/* CDA-OMVS */}
            <div className="border border-gray-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-1">
                <FileText size={14} className="text-primary-600" />
                <p className="text-sm font-semibold text-gray-800">CDA-OMVS</p>
              </div>
              <p className="text-xs text-gray-400 mb-1">
                Plusieurs fichiers possibles — backup UpdraftPlus (multi-fichiers)
              </p>
              <p className="text-xs text-primary-600 mb-3">→ Alimente l'onglet Catalogue</p>

              {dumps.cda.length > 0 && (
                <div className="flex flex-col gap-1.5 mb-2">
                  {dumps.cda.map((f) => (
                    <div key={f.path} className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileArchive size={15} className="text-green-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-gray-800 truncate">{f.filename}</p>
                          <p className="text-xs text-gray-400">{formatBytes(f.size)}</p>
                        </div>
                      </div>
                      <CheckCircle size={15} className="text-green-600 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-gray-200 hover:border-primary-300 hover:bg-primary-light/30 rounded-lg py-5 cursor-pointer transition-colors">
                {uploadingCda ? (
                  <><span className="spinner" /><span className="text-xs text-gray-500">Envoi en cours...</span></>
                ) : (
                  <>
                    <Upload size={18} className="text-gray-400" />
                    <span className="text-xs text-gray-500">
                      {dumps.cda.length > 0 ? 'Ajouter un fichier .gz supplémentaire' : 'Choisir un ou plusieurs fichiers .gz'}
                    </span>
                  </>
                )}
                <input
                  ref={cdaInputRef}
                  type="file"
                  accept=".gz"
                  multiple
                  className="hidden"
                  disabled={uploadingCda}
                  onChange={(e) => e.target.files && e.target.files.length > 0 && uploadCdaDumps(e.target.files)}
                />
              </label>
            </div>

          </div>
        </div>

        {/* ── Carte de contrôle ──────────────────────────────────────────── */}
        <div className="card p-6">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Pipeline ETL</h2>
              <p className="text-sm text-gray-500 mt-0.5">{pipelineDesc}</p>
            </div>
            <StatusBadge status={pipelineStatus} />
          </div>

          {/* Barre de progression globale */}
          <div className="mb-5">
            <div className="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>{doneSteps}/{activeStepOrder.length} étapes</span>
              <span>{isDone ? 100 : globalPercent}%</span>
            </div>
            <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isError ? 'bg-red-500' : isDone ? 'bg-green-500' : isStopped ? 'bg-amber-500' : 'bg-primary-600'
                }`}
                style={{ width: `${isDone ? 100 : globalPercent}%` }}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={startMigration}
              disabled={isRunning || isStarting}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              {isStarting ? (
                <><span className="spinner" />Démarrage...</>
              ) : (
                <><Play size={15} />Lancer la migration</>
              )}
            </button>

            {/* Bouton Arrêter — visible uniquement pendant l'exécution */}
            {(pipelineStatus === 'running' || pipelineStatus === 'stopping') && (
              <button
                onClick={stopMigration}
                disabled={isStopping}
                className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-sm font-medium transition-colors disabled:opacity-50"
              >
                {isStopping ? (
                  <><span className="spinner" />Arrêt en cours...</>
                ) : (
                  <><OctagonX size={15} />Arrêter</>
                )}
              </button>
            )}

            {(isDone || isError) && (
              <button onClick={resetMigration} className="btn-outline flex items-center gap-2">
                <RefreshCw size={15} />Réinitialiser
              </button>
            )}
          </div>
        </div>

        {/* ── Étapes du pipeline ─────────────────────────────────────────── */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {activeStepOrder.map((stepKey) => {
            const cfg = stepConfig[stepKey];
            const state = steps[stepKey];
            const Icon = cfg.icon;
            return (
              <StepCard
                key={stepKey}
                icon={Icon}
                label={cfg.label}
                color={cfg.color}
                state={state}
              />
            );
          })}
        </div>

        {/* ── Logs ───────────────────────────────────────────────────────── */}
        <div className="card overflow-hidden">
          <div
            className="flex items-center justify-between px-5 py-3 border-b border-gray-100 cursor-pointer hover:bg-gray-50"
            onClick={() => setShowLogs(!showLogs)}
          >
            <h3 className="font-medium text-gray-800 text-sm flex items-center gap-2">
              <FileText size={15} className="text-gray-400" />
              Logs temps réel
              {logs.length > 0 && (
                <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                  {logs.length}
                </span>
              )}
            </h3>
            {showLogs ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
          </div>

          {showLogs && (
            <div className="h-72 overflow-y-auto bg-gray-950 font-mono text-xs p-4">
              {logs.length === 0 ? (
                <p className="text-gray-500 italic">En attente de la migration...</p>
              ) : (
                logs.map((log, i) => (
                  <LogLine key={i} event={log} />
                ))
              )}
              <div ref={logsEndRef} />
            </div>
          )}
        </div>

        {/* ── Rapport de migration ───────────────────────────────────────── */}
        {report && <MigrationReportCard report={report} />}

      </div>
    </>
  );
}

// ── Sous-composants ──────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    idle:     { label: 'En attente',   className: 'bg-gray-100 text-gray-600' },
    running:  { label: 'En cours…',    className: 'bg-blue-100 text-blue-700 animate-pulse' },
    stopping: { label: 'Arrêt…',       className: 'bg-amber-100 text-amber-700 animate-pulse' },
    done:     { label: 'Terminée',     className: 'bg-green-100 text-green-700' },
    error:    { label: 'Erreur',       className: 'bg-red-100 text-red-700' },
  };
  const { label, className } = map[status] || map.idle;
  return (
    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${className}`}>
      {label}
    </span>
  );
}

function StepCard({
  icon: Icon, label, color, state,
}: {
  icon: React.ElementType; label: string; color: string; state?: StepState;
}) {
  const stepStatus = state?.status || 'idle';
  const isRunning  = stepStatus === 'running';
  const isDone     = stepStatus === 'done';
  const isError    = stepStatus === 'error';
  const isSkipped  = stepStatus === 'skipped';

  return (
    <div className={`card p-4 border transition-all ${
      isDone    ? 'border-green-200 bg-green-50/50' :
      isError   ? 'border-red-200 bg-red-50/50' :
      isRunning ? 'border-blue-200 bg-blue-50/50' :
      isSkipped ? 'border-gray-100 bg-gray-50/30 opacity-60' :
      'border-gray-100'
    }`}>
      <div className="flex items-center gap-2.5 mb-2">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
          isDone    ? 'bg-green-100' :
          isError   ? 'bg-red-100' :
          isRunning ? 'bg-blue-100' :
          isSkipped ? 'bg-gray-100' :
          'bg-gray-100'
        }`}>
          {isDone    ? <CheckCircle size={14} className="text-green-600" /> :
           isError   ? <XCircle size={14} className="text-red-500" /> :
           isRunning ? <RefreshCw size={14} className="text-blue-500 animate-spin" /> :
           isSkipped ? <Minus size={14} className="text-gray-400" /> :
           <Icon size={14} className="text-gray-400" />}
        </div>
        <span className={`text-xs font-medium leading-tight ${isSkipped ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
          {label}
        </span>
      </div>

      {state && !isSkipped && (
        <>
          <div className="h-1 bg-gray-200 rounded-full mb-1.5">
            <div
              className={`h-full rounded-full transition-all ${
                isDone ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-blue-500'
              }`}
              style={{ width: `${isDone ? 100 : state.percent}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 truncate">{state.message}</p>
        </>
      )}

      {isSkipped && (
        <p className="text-xs text-gray-400 italic">Non applicable</p>
      )}
    </div>
  );
}

function LogLine({ event }: { event: MigrationEvent }) {
  const colorMap: Record<string, string> = {
    start:    'text-blue-400',
    progress: 'text-gray-400',
    done:     'text-green-400',
    error:    'text-red-400',
    skipped:  'text-gray-500',
  };
  const color = colorMap[event.status] || 'text-gray-400';
  const time = new Date(event.timestamp).toLocaleTimeString('fr-FR');

  return (
    <div className="flex gap-2 mb-0.5 leading-5">
      <span className="text-gray-600 shrink-0">[{time}]</span>
      <span className="text-gray-500 shrink-0 w-20">[{event.step}]</span>
      <span className={color}>{event.message}</span>
      {event.total > 0 && event.status === 'progress' && (
        <span className="text-gray-600 ml-auto shrink-0">
          {event.count}/{event.total} ({event.percent}%)
        </span>
      )}
    </div>
  );
}

function MigrationReportCard({ report }: { report: MigrationReport }) {
  const isSuccess = report.status === 'success';
  const date = new Date(report.migration_date).toLocaleString('fr-FR');

  return (
    <div className={`card p-6 border-l-4 ${isSuccess ? 'border-green-500' : 'border-red-500'}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          {isSuccess
            ? <CheckCircle size={18} className="text-green-600" />
            : <XCircle size={18} className="text-red-500" />}
          Rapport de migration
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Clock size={12} />{date}
          </span>
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/admin/migration/report`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline text-xs flex items-center gap-1.5 py-1"
          >
            <Download size={12} />JSON
          </a>
        </div>
      </div>

      {/* Résumé */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        {[
          { label: 'MongoDB',        value: report.summary.documents_mongodb,       icon: Database,  color: 'text-green-600' },
          { label: 'Elasticsearch',  value: report.summary.documents_elasticsearch, icon: Search,    color: 'text-yellow-600' },
          { label: 'Qdrant chunks',  value: report.summary.chunks_qdrant,           icon: Cpu,       color: 'text-pink-500' },
          { label: 'Fichiers MinIO', value: report.summary.fichiers_minio,          icon: HardDrive, color: 'text-orange-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="text-center p-3 bg-gray-50 rounded-xl">
            <Icon size={20} className={`${color} mx-auto mb-1`} />
            <div className="text-xl font-bold text-gray-900">{value.toLocaleString('fr-FR')}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      {/* Avertissements */}
      {report.warnings.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {report.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 px-3 py-2 rounded-lg">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              {w}
            </div>
          ))}
        </div>
      )}

      {/* Répartition par type (catalogue CDA) */}
      {report.mongodb?.by_type && Object.keys(report.mongodb.by_type).length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Répartition par type — Catalogue CDA
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(report.mongodb.by_type).map(([type, count]) => (
              <span key={type} className="text-xs bg-primary-light text-primary-600 px-2.5 py-1 rounded-full font-medium">
                {type} · {(count as number).toLocaleString('fr-FR')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Collections Digitales */}
      {report.summary.collections_digitales && report.summary.collections_digitales.collections > 0 && (
        <div className="mt-4 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
          <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <FolderOpen size={12} />Collections Digitales
          </p>
          <div className="flex gap-4 text-sm">
            <span className="text-gray-700">
              <strong className="text-emerald-700">{report.summary.collections_digitales.collections}</strong> collections
            </span>
            <span className="text-gray-700">
              <strong className="text-emerald-700">{report.summary.collections_digitales.media_items?.toLocaleString('fr-FR')}</strong> médias
            </span>
          </div>
          {report.summary.collections_digitales.by_collection && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {Object.entries(report.summary.collections_digitales.by_collection)
                .sort(([, a], [, b]) => (b as number) - (a as number))
                .map(([slug, count]) => (
                  <span key={slug} className="text-xs bg-white border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded-full">
                    {slug} · {count}
                  </span>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
