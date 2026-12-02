import * as xlsx from "xlsx";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "@/lib/prisma";
import { mobileError, mobileOk, requireMobileStoreAuth } from "@/lib/mobile/auth";

export async function POST(request: Request) {
  const auth = requireMobileStoreAuth(request, "catalog", "create");
  if ("response" in auth) return auth.response;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".xlsx")) {
      return mobileError("اختر ملف Excel بصيغة .xlsx", 400);
    }
    if (file.size > 15 * 1024 * 1024) return mobileError("حجم الملف يجب ألا يتجاوز 15 ميجابايت", 413);
    const workbook = xlsx.read(Buffer.from(await file.arrayBuffer()), { type: "buffer" });
    const sheetName = workbook.SheetNames.find((name) => ["Products", "المنتجات"].includes(name));
    if (!sheetName) return mobileError("لم يتم العثور على ورقة المنتجات في الملف", 400);
    const rows = xlsx.utils.sheet_to_json<Record<string, any>>(workbook.Sheets[sheetName]);
    const categories = await prisma.category.findMany({
      where: { storeId: auth.storeId },
      select: { id: true, name: true },
    });
    const existing = await prisma.menuItem.findMany({
      where: { storeId: auth.storeId },
      select: { name: true, price: true },
    });
    const products = rows.filter((row) => row.Name).map((row) => {
      const price = Number.parseFloat(String(row.Price ?? "")) || 0;
      const name = String(row.Name).trim();
      const categoryName = String(row.CategoryName || "").trim();
      const category = categories.find((item) => item.name.toLocaleLowerCase() === categoryName.toLocaleLowerCase());
      const isDuplicate = existing.some((item) => item.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase() && Number(item.price) === price);
      return {
        tempId: uuidv4(),
        id: row.ID ? String(row.ID) : undefined,
        name,
        description: String(row.Description || ""),
        price,
        categoryName,
        categoryId: category?.id || "",
        image: String(row.Image || ""),
        sortOrder: Number.parseInt(String(row.SortOrder || "0"), 10) || 0,
        isActive: ["Yes", "نعم"].includes(String(row.IsActive ?? row.IsAvailable ?? "")),
        sizes: String(row.Sizes || ""),
        addons: String(row.Addons || ""),
        isDuplicate,
        selected: !isDuplicate,
      };
    });
    return mobileOk({ products, categories, duplicateCount: products.filter((item) => item.isDuplicate).length });
  } catch (error) {
    console.error("Mobile Menu Import Preview Error:", error);
    return mobileError("تعذر تحليل ملف المنيو", 400);
  }
}
