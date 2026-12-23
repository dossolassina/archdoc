import { useEffect, useState } from 'react';
import { ArrowUpRight, FileImage, FileText, FolderOpen } from 'lucide-react';
import type { DashboardStats, DocumentRecord, PaginationMeta, YearNode } from '../types/ged.ts';
import { api } from '../lib/api.ts';
import { formatBreadcrumbPath, formatBytes, formatDateFr, formatLabel } from '../lib/format.ts';
import { PaginationBar } from './PaginationBar.tsx';

interface DashboardViewProps {
  stats: DashboardStats | null;
  loading: boolean;
  tree: YearNode[];
  refreshTick: number;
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
        <div className="h-24 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-64 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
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

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Tableau de bord
        </h1>
        <button
          type="button"
          onClick={onOpenExplorerRoot}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold text-white bg-brand transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <FolderOpen className="w-4 h-4" />
          <span>Ouvrir l’arborescence</span>
        </button>
      </div>

      {/* Unified architectural KPI strip */}
      <section
        aria-label="Indicateurs clés"
        className="rounded-lg bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-300 dark:divide-zinc-700"
      >
        <div className="p-5">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Documents archivés</p>
          <p className="mt-2 text-3xl font-display font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {stats.totalDocuments}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">Actifs dans votre périmètre</p>
        </div>

        <div className="p-5 border-l border-zinc-300 dark:border-zinc-700 lg:border-l-0">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Espace utilisé</p>
          <p className="mt-2 text-3xl font-display font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {formatBytes(stats.totalSizeBytes)}
          </p>
          <p className="mt-1 text-xs font-mono-tabular font-medium text-zinc-600 dark:text-zinc-400">
            {stats.byFormat.map((f) => `${formatLabel(f.format)} : ${f.count}`).join(' · ')}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Sous-entreprises</p>
          <p className="mt-2 text-3xl font-display font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {stats.totalSubCompanies}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Sur <span className="font-mono-tabular">{stats.totalCompanies}</span> entreprise(s)
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTrash}
          className="text-left p-5 border-l border-zinc-300 dark:border-zinc-700 lg:border-l-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Corbeille</p>
          <p className="mt-2 text-3xl font-display font-bold font-mono-tabular text-zinc-950 dark:text-zinc-50">
            {stats.trashCount}
          </p>
          <p className="mt-1 text-xs font-medium text-brand">Gérer les suppressions →</p>
        </button>
      </section>

      {/* Distribution by Type + Active Sub-companies */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 p-6 rounded-lg bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 space-y-5">
          <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
            Répartition par type de document
          </h2>

          <div className="space-y-4">
            {stats.byType.map((item) => {
              const pct = stats.totalDocuments > 0 ? Math.round((item.count / stats.totalDocuments) * 100) : 0;
              const barWidth = stats.totalDocuments > 0 ? Math.max(4, Math.round((item.count / maxTypeCount) * 100)) : 0;
              return (
                <div key={item.typeId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">{item.label}</span>
                    <span className="text-[13px] font-mono-tabular font-medium text-zinc-700 dark:text-zinc-300">
                      {item.count} doc{item.count > 1 ? 's' : ''} · {pct}% · {formatBytes(item.sizeBytes)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-xs bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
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

        <div className="lg:col-span-5 p-6 rounded-lg bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 flex flex-col justify-between space-y-4">
          <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
            Accès rapide aux sous-entreprises
          </h2>

          {quickSubCompanies.length === 0 ? (
            <div className="py-8 text-center text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Aucune sous-entreprise disponible.
            </div>
          ) : (
            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {quickSubCompanies.slice(0, 6).map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onOpenSubCompany(sc.id)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/60 -mx-2 px-2 rounded-md transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">{sc.name}</p>
                    <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 truncate">{sc.path}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs font-mono-tabular font-semibold text-zinc-800 dark:text-zinc-200">
                    <span>{sc.count}</span>
                    <ArrowUpRight className="w-4 h-4 text-zinc-600 dark:text-zinc-400" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent documents table (streamlined & paginated for 10+ years of archives) */}
      <section className="rounded-lg bg-white dark:bg-[#161920] border border-zinc-300 dark:border-zinc-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-300 dark:border-zinc-700">
          <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
            Derniers documents ajoutés
          </h2>
        </div>

        {loadingDocs && recentDocs.length === 0 ? (
          <div className="p-10 text-center text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Chargement des documents...
          </div>
        ) : recentDocs.length === 0 ? (
          <div className="p-10 text-center text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Aucun document archivé pour le moment.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-100 dark:bg-zinc-800/80 border-b border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-800 dark:text-zinc-200">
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
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-6 max-w-[360px]">
                        <div className="flex items-center gap-3 min-w-0">
                          {doc.format === 'image' ? (
                            <FileImage className="w-4 h-4 shrink-0 text-zinc-600 dark:text-zinc-400" />
                          ) : (
                            <FileText className="w-4 h-4 shrink-0 text-zinc-600 dark:text-zinc-400" />
                          )}
                          <p className="font-semibold text-zinc-950 dark:text-zinc-50 truncate">{doc.title}</p>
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
                          className="text-[13px] font-medium text-zinc-800 dark:text-zinc-200 hover:text-brand hover:underline truncate block max-w-full cursor-pointer"
                        >
                          {formatBreadcrumbPath(doc)}
                        </button>
                      </td>
                      <td className="py-3.5 px-6 text-right font-mono-tabular text-[13px] font-medium text-zinc-800 dark:text-zinc-200 whitespace-nowrap">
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
      </section>
    </div>
  );
}
