export interface JwtUserPayload {
  sub: string;
  username: string;
  name: string;
  role: 'ADMIN' | 'KOORDINATOR_BGN' | 'OPERATOR_SEKOLAH' | 'KEPALA_SPPG' | 'AHLI_GIZI' | 'PETUGAS_SPPG';
}

export function getActiveToken(): string | null {
  const storedToken = localStorage.getItem('access_token');
  if (storedToken) return storedToken;

  return null;
}

export function getCurrentUserFromJwt(): JwtUserPayload | null {
  const token = getActiveToken();
  if (!token) return null;

  try {
    const base64Url = token.split('.')[1];
    if (base64Url == null) {
        return null;
    } else {
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
        atob(base64)
            .split('')
            .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
            .join('')
        );
        return JSON.parse(jsonPayload) as JwtUserPayload;
    }
  } catch {
    return null;
  }
}