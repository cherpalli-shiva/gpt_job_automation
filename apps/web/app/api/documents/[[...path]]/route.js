import { forward } from '../../../../lib/gateway'

function send(request, context) {
  return forward('resumes', request, context)
}

export { send as GET, send as POST, send as DELETE }
