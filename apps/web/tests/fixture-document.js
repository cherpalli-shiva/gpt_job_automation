import { execFileSync } from 'node:child_process'

export function sampleDocument(sections = [{ heading: 'Skills', text: 'Python\nSQL' }], format = 'docx') {
  const service = process.env.APPLYRIX_TEST_SERVICE_DIR || '../../services/resume-enhancer'
  return execFileSync('.venv/bin/python', ['-c',
    'import json,sys; from documents import export_document; sys.stdout.buffer.write(export_document(json.loads(sys.argv[1]),sys.argv[2]))',
    JSON.stringify(sections), format,
  ], { cwd: service })
}
