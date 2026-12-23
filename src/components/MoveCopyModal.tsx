import { useMemo, useState } from 'react';
import { FolderCheck, X } from 'lucide-react';
import type { YearNode } from '../types/ged.ts';

interface MoveCopyModalProps {
  mode: 'copy' | 'move';
  count: number;
  tree: YearNode[];
  onClose: () => void;
  onConfirm: (targetSubCompanyId: string) => Promise<void>;
}

export function MoveCopyModal({ mode, count, tree, onClose, onConfirm }: MoveCopyModalProps) {
  const destinations = useMemo(() => {
    const list: Array<{ id: string; label: string; path: string; sub: string }> = [];
    for (const y of tree) {
      const clsPrefix = y.classificationName ? `${y.classificationName} / ` : '';
      for (const m of y.months) {
        for (const c of m.companies) {
          for (const sc of c.subCompanies) {
            list.push({
              id: sc.id,
              path: `${clsPrefix}${y.label} / ${m.label} / ${c.name}`,
              sub: sc.name,
              label: `${clsPrefix}${y.label} / ${m.label} / ${c.name} / ${sc.name}`,
            });
          }
        }
      }
    }
    return list;
  }, [tree]);

  const [selectedId, setSelectedId] = useState(destinations[0]?.id || '');
  const [filterText, setFilterText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = destinations.filter((d) => d.label.toLowerCase().includes(filterText.trim().toLowerCase()));

  const handleSubmit = async () => {
    if (!selectedId) return;
    setSubmitting(true);
    try {
      await onConfirm(selectedId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'copy' ? 'Copier vers une sous-entreprise' : 'Déplacer vers une sous-entreprise'}
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {mode === 'copy' ? 'Copier' : 'Déplacer'} {count} document{count > 1 ? 's' : ''}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choisissez la sous-entreprise de destination (toute année, mois ou entreprise autorisée)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filtrer par année, mois, entreprise ou sous-entreprise..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
          />

          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">Aucune sous-entreprise correspondante.</div>
            ) : (
              filtered.map((dest) => {
                const active = dest.id === selectedId;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setSelectedId(dest.id)}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand-soft text-brand font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm truncate">{dest.sub}</p>
                      <p className="text-xs opacity-75 truncate">{dest.path}</p>
                    </div>
                    {active && <FolderCheck className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={!selectedId || submitting}
              onClick={handleSubmit}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-brand disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? 'Traitement...'
                : mode === 'copy'
                  ? 'Copier ici'
                  : 'Déplacer ici'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
