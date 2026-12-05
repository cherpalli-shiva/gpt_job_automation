import { forward } from '../../../../lib/gateway'

function send(request, context) {
  return forward('career-profile', request, context)
}

export { send as GET, send as POST }
