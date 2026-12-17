/**
 * WHAT A PASTE INTO THE COMPOSER ATTACHES. Plain .ts so `node --test` reaches it (pastedFiles.test.ts).
 *
 * A screenshot, or files copied in the file manager, are attached. A paste that carries words is words: Word and Excel put
 * a picture of the selection on the clipboard beside its text, and the text is what was meant - unless it is only the
 * copied files' own names, which is what macOS puts there.
 *
 * A browser names every pasted image "image.png", so each is given the time it was pasted, or three of them read as one
 * (as the feedback dialog does).
 */
export function pastedFiles(files: File[], text: string, now: Date): File[] {
  const names = new Set(files.map(f => f.name))
  if (text.split(/\r?\n/).some(line => line.trim() && !names.has(line.trim()))) return []
  const stamp = now.toTimeString().slice(0, 8).replace(/:/g, '-')
  return files.map((f, i) => {
    if (!/^image\.[a-z]+$/i.test(f.name)) return f
    const suffix = files.length > 1 ? `-${i + 1}` : ''
    return new File([f], `pasted-${stamp}${suffix}${f.name.slice(f.name.lastIndexOf('.'))}`, { type: f.type })
  })
}
