export interface SupportedDocInfo {
  extension: '.pdf' | '.docx' | '.xlsx' | '.pptx';
  mimeType: string;
  label: string;
}

export const SUPPORTED_DOC_TYPES: SupportedDocInfo[] = [
  {
    extension: '.pdf',
    mimeType: 'application/pdf',
    label: 'PDF document',
  },
  {
    extension: '.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    label: 'Word document',
  },
  {
    extension: '.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    label: 'Excel spreadsheet',
  },
  {
    extension: '.pptx',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    label: 'PowerPoint deck',
  },
];

export const MAX_DOC_BYTES = 18 * 1024 * 1024; // 18 MB raw (~24 MB base64)

export function resolveSupportedDocType(fileName: string, reportedMime?: string): SupportedDocInfo | null {
  const lower = fileName.trim().toLowerCase();
  const byExt = SUPPORTED_DOC_TYPES.find((t) => lower.endsWith(t.extension));
  if (byExt) {
    return byExt;
  }
  if (reportedMime) {
    const byMime = SUPPORTED_DOC_TYPES.find((t) => t.mimeType === reportedMime.trim().toLowerCase());
    if (byMime) {
      return byMime;
    }
  }
  return null;
}

export function validateUploadedDocument(
  fileName: string,
  sizeBytes: number,
  reportedMime?: string,
): { ok: true; docType: SupportedDocInfo } | { ok: false; error: string } {
  const docType = resolveSupportedDocType(fileName, reportedMime);
  if (!docType) {
    return {
      ok: false,
      error: 'Unsupported file type. Upload a .pdf, .docx, .xlsx, or .pptx file.',
    };
  }
  if (sizeBytes <= 0) {
    return {
      ok: false,
      error: 'The selected file is empty.',
    };
  }
  if (sizeBytes > MAX_DOC_BYTES) {
    return {
      ok: false,
      error: 'File is larger than 18 MB. Please upload a smaller document.',
    };
  }
  return { ok: true, docType };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
