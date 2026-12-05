const maxBytes = 5 * 1024 * 1024
const supportedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']

export function validateResumeFile(file) {
  if (!file || !file.size || file.size > maxBytes ||
      (!/\.(pdf|docx)$/i.test(file.name) && !supportedTypes.includes(file.type))) {
    return 'Choose one nonempty PDF or DOCX up to 5 MiB.'
  }
  return ''
}

export function uploadResume(file, onProgress, onParsing) {
  const title = file.name.replace(/\.(pdf|docx)$/i, '').replace(/[^ -~]/g, ' ').trim().slice(0, 120)
  return new Promise((resolve, reject) => {
    const upload = new XMLHttpRequest()
    const disconnected = () => reject(new Error('The upload did not finish. Check your connection and try again.'))
    upload.upload.addEventListener('progress', event => {
      if (event.lengthComputable) onProgress(Math.round(event.loaded * 100 / event.total))
    })
    upload.upload.addEventListener('load', onParsing)
    upload.addEventListener('error', disconnected)
    upload.addEventListener('timeout', disconnected)
    upload.addEventListener('abort', disconnected)
    upload.addEventListener('load', () => {
      const result = upload.response
      if (upload.status >= 200 && upload.status < 300 && result?.id && result.version) resolve(result)
      else reject(new Error(result?.detail || (upload.status === 413 ? 'Upload a document of up to 5 MiB.' :
        'The document could not be uploaded. Try again.')))
    })
    upload.open('POST', '/api/documents')
    upload.timeout = 90_000
    upload.responseType = 'json'
    upload.setRequestHeader('Content-Type', 'application/octet-stream')
    upload.setRequestHeader('X-Resume-Title', title || 'Imported resume')
    upload.send(file)
  })
}
