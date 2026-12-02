import * as xlsx from "xlsx";
import { prisma } from "@/lib/prisma";
import { mobileError, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function GET(request: Request) {
  const auth = requireMobileStoreAuth(request, "catalog", "view");
  if ("response" in auth) return auth.response;
  try {
    const store = await prisma.store.findUnique({
      where: { id: auth.storeId },
      select: {
        subdomain: true,
        categories: {
          orderBy: { sortOrder: "asc" },
          include: {
            items: {
              orderBy: { sortOrder: "asc" },
              include: { sizes: true, addons: true },
            },
          },
        },
      },
    });
    if (!store) return mobileError("المتجر غير موجود", 404);
    const products = store.categories.flatMap((category) => category.items.map((item) => ({
      ID: item.id,
      CategoryID: category.id,
      CategoryName: category.name,
      Name: item.name,
      Description: item.description || "",
      Price: item.price.toString(),
      IsActive: item.isAvailable ? "Yes" : "No",
      Image: item.image || "",
      SortOrder: item.sortOrder,
      Sizes: item.sizes.map((size) => `${size.name}:${size.price}`).join(" | "),
      Addons: item.addons.map((addon) => `${addon.name}:${addon.price}`).join(" | "),
    })));
    if (!products.length) products.push({ ID: "", CategoryID: "", CategoryName: "", Name: "", Description: "", Price: "", IsActive: "", Image: "", SortOrder: 0, Sizes: "", Addons: "" });
    const categories = store.categories.length ? store.categories.map((category) => ({
      ID: category.id,
      Name: category.name,
      Description: category.description || "",
      SortOrder: category.sortOrder,
      IsActive: category.isActive ? "Yes" : "No",
    })) : [{ ID: "", Name: "", Description: "", SortOrder: "", IsActive: "" }];
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, xlsx.utils.json_to_sheet(products), "المنتجات");
    xlsx.utils.book_append_sheet(workbook, xlsx.utils.json_to_sheet(categories), "الأقسام");
    const bytes = xlsx.write(workbook, { type: "buffer", bookType: "xlsx" });
    return new Response(bytes, {
      headers: {
        "Content-Disposition": `attachment; filename="menu_${store.subdomain}.xlsx"`,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch (error) {
    console.error("Mobile Menu Export Error:", error);
    return mobileError("تعذر تصدير المنيو", 500);
  }
}
