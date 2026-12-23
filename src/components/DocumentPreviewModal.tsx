import { useEffect, useState, type FormEvent } from 'react';
import {
  Copy,
  Download,
  Edit3,
  FileText,
  Printer,
  RotateCw,
  Save,
  Scissors,
  Share2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import mammoth from 'mammoth';
import type { DocumentRecord, DocumentTypeItem, UserProfile } from '../types/ged.ts';
import { api, fetchAuthenticatedBlob } from '../lib/api.ts';
import { downloadDocument, printDocument } from '../lib/documentActions.ts';
import { formatBreadcrumbPath, formatBytes, formatDateTimeFr, formatLabel } from '../lib/format.ts';
import { PdfCanvasViewer } from './PdfCanvasViewer.tsx';

interface DocumentPreviewModalProps {
  doc: DocumentRecord;
  user: UserProfile;
  documentTypes: DocumentTypeItem[];
  onClose: () => void;
  onUpdated: (doc: DocumentRecord) => void;
  onShare: (doc: DocumentRecord) => void;
  onCopy: (doc: DocumentRecord) => void;
  onCut: (doc: DocumentRecord) => void;
  onTrash: (doc: DocumentRecord) => void;
  onToast: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function DocumentPreviewModal({
  doc,
  user,
  documentTypes,
  onClose,
  onUpdated,
  onShare,
  onCopy,
  onCut,
  onTrash,
  onToast,
}: DocumentPreviewModalProps) {
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // Inline metadata edit state
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(doc.title);
  const [documentTypeId, setDocumentTypeId] = useState(doc.documentTypeId);
  const [tagsText, setTagsText] = useState(doc.tags.join(', '));
  const [notes, setNotes] = useState(doc.notes);
  const [saving, setSaving] = useState(false);
  const [printing, setPrinting] = useState(false);

  const canDownload = user.isAdmin || user.permissions.download;
  const canShare = user.isAdmin || user.permissions.share;
  const canPrint = user.isAdmin || user.permissions.print;
  const canMoveCopy = user.isAdmin || user.permissions.moveCopy;
  const canTrash = user.isAdmin || user.permissions.trashManage;
  const canEdit = user.isAdmin || user.permissions.uploadScan;

  useEffect(() => {
    setTitle(doc.title);
    setDocumentTypeId(doc.documentTypeId);
    setTagsText(doc.tags.join(', '));
    setNotes(doc.notes);
  }, [doc]);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);
    setPdfBuffer(null);
    setImageUrl(null);
    setTextContent(null);
    setZoom(1);
    setRotation(0);

    fetchAuthenticatedBlob(`/api/documents/${encodeURIComponent(doc.id)}/file`)
      .then(async ({ blob }) => {
        if (!active) return;
        if (doc.format === 'pdf') {
          const ab = await blob.arrayBuffer();
          if (active) setPdfBuffer(ab);
        } else if (doc.format === 'image') {
          createdUrl = URL.createObjectURL(blob);
          setImageUrl(createdUrl);
        } else {
          const lower = doc.originalFilename.toLowerCase();
          if (lower.endsWith('.docx')) {
            const ab = await blob.arrayBuffer();
            const extracted = await mammoth.extractRawText({ arrayBuffer: ab });
            if (active) setTextContent(extracted.value || 'Document Word sans texte extractible.');
          } else if (lower.endsWith('.txt')) {
            const text = await blob.text();
            if (active) setTextContent(text);
          } else {
            setTextContent(null);
          }
        }
      })
      .catch((err: any) => {
        if (active) setError(err?.message || 'Impossible de charger la prévisualisation.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [doc.id, doc.format, doc.originalFilename]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSaveMeta = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await api.updateDocument(doc.id, { title, documentTypeId, notes, tags });
      onUpdated(res.document);
      setEditing(false);
      onToast('success', 'Métadonnées du document mises à jour.');
    } catch (err: any) {
      onToast('error', err?.message || 'Impossible d’enregistrer les modifications.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-zinc-950/85"
      role="dialog"
      aria-modal="true"
      aria-label={`Prévisualisation de ${doc.title}`}
    >
      {/* Top toolbar */}
      <header className="h-14 px-4 sm:px-6 bg-white dark:bg-zinc-900 border-b border-zinc-300 dark:border-zinc-700 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0 flex items-center gap-3">
          <FileText className="w-4 h-4 text-brand shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 truncate">{doc.title}</h2>
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300 truncate hidden sm:block">
              {doc.documentTypeLabel} · {formatBreadcrumbPath(doc)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(doc.format === 'image' || doc.format === 'pdf') && (
            <div className="hidden md:flex items-center gap-1 mr-2 pr-2 border-r border-zinc-300 dark:border-zinc-700">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.2).toFixed(2)))}
                className="p-1.5 rounded text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Dézoomer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono-tabular font-semibold w-12 text-center text-zinc-800 dark:text-zinc-200">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.2).toFixed(2)))}
                className="p-1.5 rounded text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Zoomer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="p-1.5 rounded text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Pivoter 90°"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
          )}

          {canPrint && !doc.deletedAt && (
            <button
              type="button"
              disabled={printing}
              onClick={async () => {
                setPrinting(true);
                try {
                  await printDocument(doc);
                } catch (e: any) {
                  onToast('error', e?.message || 'Erreur lors de l’impression.');
                } finally {
                  setPrinting(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              title="Imprimer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden lg:inline">{printing ? 'Préparation...' : 'Imprimer'}</span>
            </button>
          )}

          {canShare && !doc.deletedAt && (
            <button
              type="button"
              onClick={() => onShare(doc)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
              title="Partager"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden lg:inline">Partager</span>
            </button>
          )}

          {canMoveCopy && !doc.deletedAt && (
            <>
              <button
                type="button"
                onClick={() => onCopy(doc)}
                className="p-1.5 rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Copier vers le presse-papiers"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onCut(doc)}
                className="p-1.5 rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Couper / Déplacer"
              >
                <Scissors className="w-4 h-4" />
              </button>
            </>
          )}

          {canDownload && (
            <button
              type="button"
              onClick={() =>
                downloadDocument(doc).catch((e) => onToast('error', e?.message || 'Erreur de téléchargement.'))
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-white bg-brand cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Télécharger</span>
            </button>
          )}

          {canTrash && !doc.deletedAt && (
            <button
              type="button"
              onClick={() => onTrash(doc)}
              className="p-1.5 rounded-md text-red-600 dark:text-red-400 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
              title="Envoyer à la corbeille"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la prévisualisation"
            className="ml-1 p-1.5 rounded-md text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main viewport + right metadata panel */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Document stage */}
        <div className="flex-1 min-h-0 bg-zinc-200 dark:bg-zinc-950 flex flex-col overflow-hidden">
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Chargement du document...
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center p-6 text-center text-sm font-medium text-red-700 dark:text-red-400">
              {error}
            </div>
          ) : doc.format === 'pdf' && pdfBuffer ? (
            <PdfCanvasViewer data={pdfBuffer} zoom={zoom} rotation={rotation} title={doc.title} />
          ) : doc.format === 'image' && imageUrl ? (
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center">
              <img
                src={imageUrl}
                alt={doc.title}
                referrerPolicy="no-referrer"
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transition: 'transform 160ms ease',
                }}
                className="max-w-full max-h-full object-contain shadow-md bg-white border border-zinc-300"
              />
            </div>
          ) : doc.format === 'text' && textContent !== null ? (
            <div className="flex-1 overflow-auto p-4 sm:p-8">
              <div className="max-w-3xl mx-auto p-6 sm:p-10 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 shadow-xs">
                <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-zinc-900 dark:text-zinc-100">
                  {textContent}
                </pre>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <FileText className="w-12 h-12 text-zinc-500" />
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 max-w-md">
                L’aperçu direct n’est pas disponible pour ce format binaire ({doc.originalFilename}).
              </p>
              {canDownload && (
                <button
                  type="button"
                  onClick={() => downloadDocument(doc)}
                  className="px-4 py-2 rounded-md text-sm font-semibold text-white bg-brand cursor-pointer"
                >
                  Télécharger le fichier
                </button>
              )}
            </div>
          )}
        </div>

        {/* Metadata sidebar */}
        <aside className="w-full lg:w-[340px] shrink-0 bg-white dark:bg-zinc-900 border-t lg:border-t-0 lg:border-l border-zinc-300 dark:border-zinc-700 overflow-y-auto p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Informations & Métadonnées
            </h3>
            {canEdit && !doc.deletedAt && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Modifier</span>
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSaveMeta} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Titre</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Type de document</label>
                <select
                  value={documentTypeId}
                  onChange={(e) => setDocumentTypeId(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50"
                >
                  {documentTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Tags (séparés par virgule)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="facture, urgent, 2026"
                  className="w-full px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Description / Notes</label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-sm text-zinc-950 dark:text-zinc-50"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold text-white bg-brand cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3 py-2 rounded-md text-xs font-semibold border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            </form>
          ) : (
            <dl className="space-y-3.5 text-sm">
              <div>
                <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Type de document</dt>
                <dd className="mt-0.5 font-bold" style={{ color: doc.documentTypeColor }}>
                  {doc.documentTypeLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Emplacement hiérarchique</dt>
                <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">{formatBreadcrumbPath(doc)}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div>
                  <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Format</dt>
                  <dd className="mt-0.5 font-semibold text-zinc-900 dark:text-zinc-100">{formatLabel(doc.format)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Taille</dt>
                  <dd className="mt-0.5 font-mono-tabular font-medium text-zinc-900 dark:text-zinc-100">
                    {formatBytes(doc.sizeBytes)}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Fichier d’origine</dt>
                <dd className="mt-0.5 font-mono-tabular text-xs text-zinc-800 dark:text-zinc-200 break-all">
                  {doc.originalFilename}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div>
                  <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Auteur</dt>
                  <dd className="mt-0.5 font-medium text-zinc-900 dark:text-zinc-100">{doc.authorName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Date d’ajout</dt>
                  <dd className="mt-0.5 font-mono-tabular text-xs font-medium text-zinc-900 dark:text-zinc-100">
                    {formatDateTimeFr(doc.createdAt)}
                  </dd>
                </div>
              </div>
              {doc.tags.length > 0 && (
                <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                  <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Mots-clés</dt>
                  <dd className="mt-1 text-[13px] font-medium text-zinc-800 dark:text-zinc-200">
                    {doc.tags.join(' · ')}
                  </dd>
                </div>
              )}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <dt className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">Description / Notes</dt>
                <dd className="mt-1 text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-wrap">
                  {doc.notes || 'Aucune note associée.'}
                </dd>
              </div>
            </dl>
          )}
        </aside>
      </div>
    </div>
  );
}
