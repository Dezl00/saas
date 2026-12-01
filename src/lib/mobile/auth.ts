import { NextResponse } from "next/server";
import {
  hasPermission,
  type PermissionAction,
  type PermissionModule,
  type Permissions,
} from "@/lib/permissions";
import { verifyMobileToken, type MobileRole } from "./jwt";

export interface MobileSessionUser {
  id: string;
  role: MobileRole;
  storeId: string | null;
  staffId: string | null;
  staffPermissions: Permissions | null;
  impersonatingStoreId: string | null;
}

export function mobileError(
  error: string,
  status: number = 400,
  code?: string
) {
  return NextResponse.json(
    { ok: false, error, ...(code ? { code } : {}) },
    { status }
  );
}

export function mobileOk<T>(data: T, status: number = 200, headers?: HeadersInit) {
  return NextResponse.json({ ok: true, data }, { status, headers });
}

/**
 * Purely stateless Bearer JWT verification (0 DB queries per request).
 */
export function authenticateMobileRequest(
  request: Request
): MobileSessionUser | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const payload = verifyMobileToken(token, "access");
  if (!payload) return null;

  const effectiveStoreId =
    payload.role === "ADMIN" && payload.impersonatingStoreId
      ? payload.impersonatingStoreId
      : payload.storeId;

  return {
    id: payload.sub,
    role: payload.role,
    storeId: effectiveStoreId,
    staffId: payload.staffId,
    staffPermissions: payload.staffPermissions,
    impersonatingStoreId: payload.impersonatingStoreId ?? null,
  };
}

export function requireMobileAuth(
  request: Request
): { user: MobileSessionUser } | { response: NextResponse } {
  const user = authenticateMobileRequest(request);
  if (!user) {
    return {
      response: mobileError("غير مصرح لك، يرجى تسجيل الدخول", 401, "UNAUTHORIZED"),
    };
  }
  return { user };
}

export function requireMobileStoreAuth(
  request: Request,
  module?: PermissionModule,
  action?: PermissionAction
): { user: MobileSessionUser; storeId: string } | { response: NextResponse } {
  const authResult = requireMobileAuth(request);
  if ("response" in authResult) return authResult;

  const { user } = authResult;
  if (!user.storeId) {
    return {
      response: mobileError("لا يوجد متجر مرتبط بهذا الحساب", 403, "NO_STORE"),
    };
  }

  if (module && action) {
    const allowed = hasPermission({ user }, module, action);
    if (!allowed) {
      return {
        response: mobileError("ليس لديك صلاحية للقيام بهذه العملية", 403, "FORBIDDEN"),
      };
    }
  }

  return { user, storeId: user.storeId };
}

export function requireMobileAdmin(
  request: Request
): { user: MobileSessionUser } | { response: NextResponse } {
  const authResult = requireMobileAuth(request);
  if ("response" in authResult) return authResult;

  if (authResult.user.role !== "ADMIN") {
    return {
      response: mobileError("صلاحية غير كافية (للأدمن فقط)", 403, "FORBIDDEN"),
    };
  }

  return authResult;
}
