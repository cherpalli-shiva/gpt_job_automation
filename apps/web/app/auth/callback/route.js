import { completeAuthentication } from '../complete'

export function GET(request) {
  return completeAuthentication(request, 'google')
}
