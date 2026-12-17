/**
 * WHICH FILES A MESSAGE TAKES. Plain .ts so `node --test` reaches it (attachmentTypes.test.ts).
 *
 * The file picker was the only thing holding the list: its `accept` filters what the dialog shows, and
 * a file DROPPED on the page (or picked with "All files") went past it. A program, an archive or a
 * video was uploaded, shown as an attached chip and sent with the message, for the assistant to find
 * out a step later that nothing can read it (the 2026-12-09 UX audit). The uploader now asks here
 * first and says so on the chip, before anything leaves the computer.
 */
export const ATTACHMENT_EXTENSIONS = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'msg', 'epub', 'txt', 'csv', 'md',
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tif', 'tiff',
] as const

/** The picker's `accept` attribute: every extension with its dot, comma-separated. */
export const ATTACHMENT_ACCEPT = ATTACHMENT_EXTENSIONS.map(e => `.${e}`).join(',')

/** Whether a file of this name is one a message takes - by its last extension, whatever its case. */
export function attachable(fileName: string): boolean {
  const dot = fileName.lastIndexOf('.')
  if (dot <= 0 || dot === fileName.length - 1) return false
  const ext = fileName.slice(dot + 1).toLowerCase()
  return (ATTACHMENT_EXTENSIONS as readonly string[]).includes(ext)
}
