import { forward } from '../../../../lib/gateway'

export function GET(request, context) {
  return forward('reference-data', request, context)
}
