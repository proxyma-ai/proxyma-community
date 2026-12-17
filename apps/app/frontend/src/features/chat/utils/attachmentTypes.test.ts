import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ATTACHMENT_ACCEPT, attachable } from './attachmentTypes.ts'

test('documents, sheets, text and pictures are taken, whatever the case', () => {
  for (const name of ['prices.txt', 'Report.PDF', 'notes.md', 'photo.JPG', 'q3.xlsx', 'scan.tiff', 'a.b.docx']) {
    assert.equal(attachable(name), true, name)
  }
})

test('a program, an archive, a video and a file with no extension are not', () => {
  for (const name of ['program.exe', 'backup.zip', 'clip.mp4', 'README', '.gitignore', 'trailing.', 'report.pdf.exe']) {
    assert.equal(attachable(name), false, name)
  }
})

test('the picker is offered exactly the extensions that are taken', () => {
  assert.equal(ATTACHMENT_ACCEPT.startsWith('.pdf,.doc,.docx'), true)
  for (const part of ATTACHMENT_ACCEPT.split(',')) assert.equal(attachable(`x${part}`), true, part)
})
