export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const EXCEL_UTF8_MARK = '\uFEFF';

export function downloadText(text: string, fileName: string, type: string) {
  const content = type.startsWith('text/csv') ? `${EXCEL_UTF8_MARK}${text}` : text;
  downloadBlob(new Blob([content], { type: `${type};charset=utf-8` }), fileName);
}

export function mailtoLink(to: string, subject: string, body: string): string {
  const limit = 1800;
  const trimmedBody = body.length > limit ? `${body.slice(0, limit)}\n\n[The full letter is in the attached PDF.]` : body;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(trimmedBody)}`;
}
