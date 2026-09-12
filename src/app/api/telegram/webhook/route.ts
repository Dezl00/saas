import { NextRequest, NextResponse } from "next/server";
import { createUserWithStore } from "@/app/(auth)/actions";
import { sendTelegramMessage } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Check if it's a message
    if (!body.message || !body.message.text) {
      return NextResponse.json({ success: true });
    }

    const chatId = body.message.chat.id.toString();
    const text = body.message.text.trim();
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

    // Security: Only accept messages from the admin
    if (adminChatId && chatId !== adminChatId) {
      console.warn(`Unauthorized access attempt from chat ID: ${chatId}`);
      return NextResponse.json({ success: true }); // Always return 200 to Telegram
    }

    // Command: /newstore
    if (text.startsWith("/newstore")) {
      const lines = text.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
      
      // format expected:
      // /newstore
      // Name: John
      // Email: test@test.com
      // Password: 123
      // Phone: 010 (optional)
      
      if (lines.length < 4) {
        await sendTelegramMessage("❌ <b>صيغة غير صحيحة</b>\nيجب أن تكون كالتالي:\n/newstore\nالاسم: ...\nالايميل: ...\nالباسورد: ...\nالهاتف: ...");
        return NextResponse.json({ success: true });
      }

      let name = "";
      let email = "";
      let password = "";
      let phone = "";

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith("الاسم:") || line.toLowerCase().startsWith("name:")) name = line.split(":")[1].trim();
        else if (line.startsWith("الايميل:") || line.toLowerCase().startsWith("email:")) email = line.split(":")[1].trim();
        else if (line.startsWith("الباسورد:") || line.toLowerCase().startsWith("password:")) password = line.split(":")[1].trim();
        else if (line.startsWith("الهاتف:") || line.toLowerCase().startsWith("phone:")) phone = line.split(":")[1].trim();
      }

      if (!name || !email || !password) {
        await sendTelegramMessage("❌ <b>بيانات ناقصة</b>\nتأكد من توفر الاسم، الايميل، والباسورد.");
        return NextResponse.json({ success: true });
      }

      // Check if email already exists
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        await sendTelegramMessage("❌ <b>خطأ:</b> البريد الإلكتروني مسجل مسبقاً.");
        return NextResponse.json({ success: true });
      }

      const userData = { name, email, password, phone };
      
      try {
        await createUserWithStore(userData, true, null);
        await sendTelegramMessage(`✅ <b>تم إنشاء المتجر بنجاح!</b>\nصاحب المتجر: ${name}`);
      } catch (err: any) {
        await sendTelegramMessage(`❌ <b>حدث خطأ أثناء الإنشاء:</b> ${err.message}`);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return NextResponse.json({ success: true });
  }
}
