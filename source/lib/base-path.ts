// Im WordPress-Plugin liegt die App unter einem festen Unterpfad. Für die normale Website bleibt der Pfad leer.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export function stripBasePath(pathname: string) {
  const basePath = BASE_PATH.replace(/\/+$/, '')
  if (!basePath) return pathname
  if (pathname === basePath) return '/'
  return pathname.startsWith(`${basePath}/`) ? pathname.slice(basePath.length) || '/' : pathname
}

export function withBasePath(path: string) {
  return `${BASE_PATH}${path}`
}
