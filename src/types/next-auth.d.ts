import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      storeId: string | null;
      staffId?: string | null;
      staffPermissions?: any;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }

  interface User {
    role: string;
    storeId: string | null;
    staffId?: string | null;
    staffPermissions?: any;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
    id: string;
    storeId: string | null;
    staffId?: string | null;
    staffPermissions?: any;
  }
}
