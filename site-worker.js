export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const response = await env.ASSETS.fetch(request)
    if (response.status === 404 && request.method === 'GET' && !url.pathname.includes('.')) {
      const fallback = new URL('/index.html', url)
      return env.ASSETS.fetch(new Request(fallback.toString(), request))
    }
    return response
  },
}
