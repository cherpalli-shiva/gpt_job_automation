import { forward } from '../../../../lib/gateway'

function send(request, context) {
  return forward('projects', request, context)
}

export { send as GET, send as POST, send as DELETE }
