import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { portraitMattingModel } from '@/features/tools/image-background-remover/domain/model'
import { backgroundRemovalCandidates } from '@/features/tools/image-background-remover/domain/reference'

/** Compared without line endings, so a Windows checkout reads the same as CI. */
function read(path: string) {
  return readFileSync(resolve(process.cwd(), path), 'utf8').replaceAll('\r\n', '\n')
}

const notices = read('public/third-party-notices.txt')
const { dependencies } = JSON.parse(read('package.json')) as { dependencies: Record<string, string> }

describe('third-party notices', () => {
  it.each(['pdfjs-dist', '@cantoo/pdf-lib', 'onnxruntime-web'])('names %s at the version it ships', (name) => {
    expect(notices).toContain(`${dependencies[name]} (npm: ${name})`)
  })

  it('names the revision and file of the portrait model it ships', () => {
    const model = backgroundRemovalCandidates.find(candidate => candidate.id === portraitMattingModel.candidateId)!

    expect(notices).toContain(`MODNet, revision ${model.revision}`)
    expect(notices).toContain(model.file)
  })

  it('keeps the copyright lines', () => {
    expect(notices).toContain('Copyright 2024 Mozilla Foundation')
    expect(notices).toContain('Copyright (c) 2019 Andrew Dillon')
    expect(notices).toContain('Copyright (c) Microsoft Corporation')
  })

  it('carries the full licence texts the packages ship', () => {
    const mit = read('node_modules/@cantoo/pdf-lib/LICENSE.md')

    expect(notices).toContain(mit.slice(mit.indexOf('Permission is hereby granted')).trim())
    expect(notices).toContain(read('node_modules/pdfjs-dist/LICENSE').replace(/^\n+/, '').trimEnd())
  })
})
