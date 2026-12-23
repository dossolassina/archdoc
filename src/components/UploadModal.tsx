import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { FileText, Trash2, Upload, X } from 'lucide-react';
import type { DocumentTypeItem } from '../types/ged.ts';
import { api } from '../lib/api.ts';
import { formatBytes } from '../lib/format.ts';

interface UploadModalProps {
  subCompanyId: string;
  destinationPath: string;
  documentTypes: DocumentTypeItem[];
  initialFiles?: File[];
  onClose: () => void;
  onUploaded: (count: number) => void;
}

const ACCEPTED_EXT = '.pdf,.jpg,.jpeg,.png,.webp,.txt,.doc,.docx';

export function UploadModal({
  subCompanyId,
  destinationPath,
  documentTypes,
  initialFiles = [],
  onClose,
  onUploaded,
}: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [files, setFiles] = useState<File[]>(initialFiles);
  const [documentTypeId, setDocumentTypeId] = useState(documentTypes[0]?.id || '');
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState('');
  const [notes, setNotes] = useState('');
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const appendFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    setFiles((prev) => [...prev, ...arr]);
    setError(null);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      appendFiles(e.dataTransfer.files);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      setError('Veuillez sélectionner au moins un fichier à téléverser.');
      return;
    }
    if (!documentTypeId) {
      setError('Veuillez choisir un type de document obligatoire.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.uploadDocuments({
        subCompanyId,
        documentTypeId,
        title: title.trim() || undefined,
        tags: tags.trim() || undefined,
        notes: notes.trim() || undefined,
        files,
      });
      onUploaded(res.documents.length);
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du téléversement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Téléverser des documents"
    >
      <div className="w-full max-w-xl max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Téléverser des documents
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Destination : {destinationPath}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`p-6 rounded-xl border-2 border-dashed text-center transition-colors cursor-pointer ${
              dragging
                ? 'border-brand bg-brand-soft'
                : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 bg-slate-50 dark:bg-slate-950/60'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={ACCEPTED_EXT}
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) appendFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <Upload className="w-7 h-7 mx-auto text-slate-400" />
            <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              Glissez-déposez vos fichiers ici ou cliquez pour parcourir
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Formats acceptés : PDF, JPG, PNG, WEBP, TXT, DOC, DOCX (max. 25 Mo / fichier)
            </p>
          </div>

          {files.length > 0 && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {files.map((f, idx) => (
                <div key={`${f.name}-${idx}`} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate text-slate-800 dark:text-slate-200 font-medium">{f.name}</span>
                    <span className="font-mono-tabular text-slate-400 shrink-0">{formatBytes(f.size)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-red-600 dark:text-red-400 hover:text-red-700 cursor-pointer"
                    aria-label={`Retirer ${f.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Mandatory Document Type */}
          <div className="space-y-1.5">
            <label htmlFor="upload-type" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Type de document <span className="text-red-500">*</span>
            </label>
            <select
              id="upload-type"
              required
              value={documentTypeId}
              onChange={(e) => setDocumentTypeId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              {documentTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="upload-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Titre personnalisé (optionnel)
              </label>
              <input
                id="upload-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Sinon nom du fichier"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="upload-tags" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tags (optionnel, séparés par virgule)
              </label>
              <input
                id="upload-tags"
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="urgent, facture, banque"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="upload-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Description / Notes (indexé dans la recherche)
            </label>
            <textarea
              id="upload-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Référence, numéro de chèque, contexte du courrier..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || files.length === 0}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-brand disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {submitting
                ? 'Téléversement...'
                : `Enregistrer ${files.length > 0 ? `(${files.length})` : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
