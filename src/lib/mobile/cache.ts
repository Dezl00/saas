import { revalidateTag } from "next/cache";

export function invalidateCatalogCache(storeId: string) {
  (revalidateTag as (tag: string, profile: string) => void)(
    `store-catalog-v2-${storeId}`,
    "default"
  );
}

export function invalidateBannersCache(storeId: string) {
  (revalidateTag as (tag: string, profile: string) => void)(
    `store-banners-${storeId}`,
    "default"
  );
}

export function invalidateStoreInfoCache(subdomain?: string | null) {
  if (!subdomain) return;
  (revalidateTag as (tag: string, profile: string) => void)(
    `store-${subdomain}`,
    "default"
  );
}

export function invalidatePlatformSettingsCache() {
  (revalidateTag as (tag: string, profile: string) => void)(
    "platform-settings",
    "default"
  );
}
