import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';

/**
 * Interceptor HTTP real alinhado ao `JwtAuthGlobalFilter` e `RbacHelper` do `smart_cash_api`:
 * - `Authorization: Bearer <jwt>`
 * - `X-Actor-Id` & `X-Actor-Role`
 * - `X-Internal-Key` (quando configurado para ambientes sem Gateway JWT)
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const session = auth.session();

  if (!session) {
    return next(req);
  }

  const headers: Record<string, string> = {
    'X-Actor-Id': session.actorId,
    'X-Actor-Role': session.role,
    'X-Client-Channel': 'WEB_ADMIN',
  };

  if (session.accessToken) {
    headers['Authorization'] = `Bearer ${session.accessToken}`;
  }

  if (session.internalKey) {
    headers['X-Internal-Key'] = session.internalKey;
  }

  return next(req.clone({ setHeaders: headers }));
};
