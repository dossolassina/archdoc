import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Database,
  FileImage,
  FileText,
  FolderOpen,
  HardDrive,
  Layers,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { BrandSettings, DashboardStats, DocumentRecord, PaginationMeta, YearNode } from '../types/ged.ts';
import { api } from '../lib/api.ts';
import { formatBreadcrumbPath, formatBytes, formatDateFr } from '../lib/format.ts';
import { PaginationBar } from './PaginationBar.tsx';

interface DashboardViewProps {
  stats: DashboardStats | null;
  loading: boolean;
  tree: YearNode[];
  refreshTick: number;
  brand: BrandSettings;
  onOpenSubCompany: (subCompanyId: string) => void;
  onPreviewDocument: (doc: DocumentRecord) => void;
  onOpenTrash: () => void;
  onOpenExplorerRoot: () => void;
}

export function DashboardView({
  stats,
  loading,
  tree,
  refreshTick,
  brand,
  onOpenSubCompany,
  onPreviewDocument,
  onOpenTrash,
  onOpenExplorerRoot,
}: DashboardViewProps) {
  const [recentDocs, setRecentDocs] = useState<DocumentRecord[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 1,
  });
  const [loadingDocs, setLoadingDocs] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingDocs(true);
    api
      .getDocuments({ page, pageSize, sortBy: 'createdAt', sortDir: 'desc' })
      .then((res) => {
        if (!active) return;
        setRecentDocs(res.documents);
        setPagination(res.pagination);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDocs(false);
      });
    return () => {
      active = false;
    };
  }, [page, pageSize, refreshTick]);

  if (loading && !stats) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      </div>
    );
  }

  if (!stats) return null;

  const quickSubCompanies: Array<{ id: string; path: string; name: string; count: number }> = [];
  for (const y of tree) {
    for (const m of y.months) {
      for (const c of m.companies) {
        for (const sc of c.subCompanies) {
          quickSubCompanies.push({
            id: sc.id,
            name: sc.name,
            path: `${y.label} / ${m.label} / ${c.name}`,
            count: sc.documentCount,
          });
        }
      }
    }
  }

  const maxTypeCount = Math.max(1, ...stats.byType.map((t) => t.count));
  const storageLimitBytes = 5 * 1024 * 1024 * 1024;
  const storageUsagePct = Math.min(100, Math.round((stats.totalSizeBytes / storageLimitBytes) * 100));

  return (
    <div className="space-y-6 pb-8">
      {/* Hero Welcome Banner with user's theme primary color */}
      <div
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-xl"
        style={{ backgroundColor: brand?.primaryColor || '#1D4ED8' }}
      >
        <div className="absolute -right-10 -bottom-10 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold tracking-wide uppercase text-white">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span>Espace de Gestion Documentaire & Archivage</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Tableau de bord opérationnel
            </h1>
            <p className="text-sm text-white/95 max-w-xl leading-relaxed font-medium">
              Supervisez l’ensemble de vos archives multi-classeurs, analysez les volumes documentaires en temps réel et naviguez instantanément vers vos espaces clés.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenExplorerRoot}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-zinc-950 bg-white hover:bg-zinc-100 shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4 text-zinc-950" />
              <span>Explorer</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrash}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-black/20 hover:bg-black/30 backdrop-blur-md transition-all cursor-pointer whitespace-nowrap border border-white/20"
            >
              <Trash2 className="w-4 h-4" />
              <span>Corbeille ({stats.trashCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Documents */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 shadow-xs hover:border-brand/60 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Documents Actifs
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 group-hover:scale-110 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-display font-black font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {stats.totalDocuments}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Périmètre sécurisé & indexé</span>
          </div>
        </div>

        {/* Card 2: Storage */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 shadow-xs hover:border-brand/60 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Stockage Utilisé
            </span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 group-hover:scale-110 transition-transform">
              <HardDrive className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-display font-black font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {formatBytes(stats.totalSizeBytes)}
          </p>
          <div className="mt-2 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
              <span>Quota indicatif (5 Go)</span>
              <span>{storageUsagePct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-500"
                style={{ width: `${storageUsagePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 3: Sub-companies */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 shadow-xs hover:border-brand/60 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Groupes & Entités
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 group-hover:scale-110 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-display font-black font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {stats.totalSubCompanies}
          </p>
          <p className="mt-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Répartis sur <strong className="font-mono-tabular text-zinc-900 dark:text-zinc-100">{stats.totalCompanies}</strong> entreprise{stats.totalCompanies > 1 ? 's' : ''}
          </p>
        </div>

        {/* Card 4: Trash */}
        <button
          type="button"
          onClick={onOpenTrash}
          className="p-5 rounded-2xl bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 shadow-xs hover:border-red-400 dark:hover:border-red-600 transition-all text-left group cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
              Corbeille
            </span>
            <div className={`p-2 rounded-xl ${stats.trashCount > 0 ? 'bg-red-100 dark:bg-red-950 text-red-700 animate-pulse' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'}`}>
              <Trash2 className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-display font-black font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {stats.trashCount}
          </p>
          <p className="mt-2 text-xs font-bold text-brand group-hover:underline flex items-center gap-1">
            <span>Rétention 30 jours</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </p>
        </button>
      </div>

      {/* Analytics Hub: Document Type Distribution & Active Sub-companies */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Type breakdown */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <Database className="w-4 h-4 text-brand" />
              <span>Répartition par typologie de pièces</span>
            </h2>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200">
              {stats.byType.length} catégories
            </span>
          </div>

          <div className="space-y-4">
            {stats.byType.map((item) => {
              const pct = stats.totalDocuments > 0 ? Math.round((item.count / stats.totalDocuments) * 100) : 0;
              const barWidth = stats.totalDocuments > 0 ? Math.max(6, Math.round((item.count / maxTypeCount) * 100)) : 0;
              return (
                <div key={item.typeId} className="space-y-2 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-xs font-mono-tabular font-bold text-zinc-800 dark:text-zinc-200">
                      {item.count} doc{item.count > 1 ? 's' : ''} ({pct}%) · {formatBytes(item.sizeBytes)}
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-full transition-all duration-500 shadow-xs"
                      style={{
                        width: `${item.count > 0 ? barWidth : 0}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick sub-companies */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand" />
              <span>Accès rapide groupes</span>
            </h2>
            <span className="text-xs font-mono-tabular font-bold text-zinc-800 dark:text-zinc-200">
              {quickSubCompanies.length} {quickSubCompanies.length > 1 ? 'totaux' : 'total'}
            </span>
          </div>

          {quickSubCompanies.length === 0 ? (
            <div className="py-12 text-center text-sm font-semibold text-zinc-700 dark:text-zinc-300">
              Aucun groupe disponible.
            </div>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800 flex-1 overflow-y-auto max-h-[340px]">
              {quickSubCompanies.slice(0, 6).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onOpenSubCompany(sc.id)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/60 -mx-2 px-2.5 rounded-xl transition-all cursor-pointer group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-zinc-950 dark:text-zinc-50 group-hover:text-brand transition-colors truncate">
                      {sc.name}
                    </p>
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate mt-0.5">{sc.path}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-xs font-mono-tabular font-bold text-zinc-900 dark:text-zinc-100 group-hover:bg-brand group-hover:text-white transition-colors">
                    <span>{sc.count}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent documents stream */}
      <div className="rounded-2xl bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-300 dark:border-zinc-700 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
            Derniers documents archivés
          </h2>
          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
            Flux chronologique en temps réel
          </span>
        </div>

        {loadingDocs && recentDocs.length === 0 ? (
          <div className="p-12 text-center text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Chargement des documents...
          </div>
        ) : recentDocs.length === 0 ? (
          <div className="p-12 text-center text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            Aucun document archivé pour le moment.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    <th className="py-3 px-6">Document</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Emplacement</th>
                    <th className="py-3 px-6 text-right">Date d’ajout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
                  {recentDocs.map((doc) => (
                    <tr
                      key={doc.id}
                      onClick={() => onPreviewDocument(doc)}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-6 max-w-[380px]">
                        <div className="flex items-center gap-3 min-w-0">
                          {doc.format === 'image' ? (
                            <FileImage className="w-4 h-4 shrink-0 text-zinc-700 dark:text-zinc-300 group-hover:text-brand" />
                          ) : (
                            <FileText className="w-4 h-4 shrink-0 text-zinc-700 dark:text-zinc-300 group-hover:text-brand" />
                          )}
                          <div className="min-w-0 flex-1 flex items-center gap-2">
                            <p className="font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-brand truncate">
                              {doc.title}
                            </p>
                            {doc.tags && doc.tags.length > 0 && (
                              <div className="hidden sm:flex items-center gap-1 shrink-0">
                                {doc.tags.slice(0, 2).map((t) => (
                                  <span
                                    key={t.name}
                                    style={{ backgroundColor: `${t.color}20`, color: t.color, borderColor: `${t.color}50` }}
                                    className="px-1.5 py-0.5 rounded text-[10px] font-bold border"
                                  >
                                    {t.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-[13px] font-bold" style={{ color: doc.documentTypeColor }}>
                        {doc.documentTypeLabel}
                      </td>
                      <td className="py-3.5 px-4 max-w-[300px]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenSubCompany(doc.subCompanyId);
                          }}
                          className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 hover:text-brand hover:underline truncate block max-w-full cursor-pointer"
                        >
                          {formatBreadcrumbPath(doc)}
                        </button>
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono-tabular text-[13px] font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        {formatDateFr(doc.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationBar
              pagination={pagination}
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize);
                setPage(1);
              }}
              pageSizeOptions={[10, 25, 50]}
            />
          </>
        )}
      </div>
    </div>
  );
}
