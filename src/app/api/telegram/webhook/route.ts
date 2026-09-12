import { NextRequest, NextResponse } from "next/server";
import { createUserWithStore } from "@/app/(auth)/actions";
import { sendTelegramMessage } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";

// Helper to get bot state
async function getBotState() {
  const settings = await prisma.platformSetting.findFirst();
  if (settings?.telegramBotState) {
    try {
      return JSON.parse(settings.telegramBotState);
    } catch {
      return { step: "IDLE", data: {} };
    }
  }
  return { step: "IDLE", data: {} };
}

// Helper to save bot state
async function saveBotState(state: any) {
  const settings = await prisma.platformSetting.findFirst();
  if (settings) {
    await prisma.platformSetting.update({
      where: { id: settings.id },
      data: { telegramBotState: JSON.stringify(state) }
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    if (!body.message) {
      return NextResponse.json({ success: true });
    }

    const chatId = body.message.chat.id.toString();
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

    if (adminChatId && chatId !== adminChatId) {
      return NextResponse.json({ success: true });
    }

    const text = (body.message.text || "").trim();
    const photo = body.message.photo;

    // Command: /cancel
    if (text === "/cancel") {
      await saveBotState({ step: "IDLE", data: {} });
      await sendTelegramMessage("❌ تم إلغاء العملية الحالية.");
      return NextResponse.json({ success: true });
    }

    const state = await getBotState();

    // Command: /newstore
    if (text === "/newstore") {
      await saveBotState({ step: "WAITING_EMAIL", data: {} });
      await sendTelegramMessage("✅ لنبدأ في إنشاء المتجر خطوة بخطوة.\n\nالرجاء إدخال **البريد الإلكتروني** لصاحب المتجر:\n(أو أرسل /cancel للإلغاء)");
      return NextResponse.json({ success: true });
    }

    // Process State
    if (state.step === "WAITING_EMAIL") {
      if (!text.includes("@")) {
        await sendTelegramMessage("❌ بريد إلكتروني غير صالح. حاول مرة أخرى:");
        return NextResponse.json({ success: true });
      }
      state.data.email = text;
      state.step = "WAITING_PASSWORD";
      await saveBotState(state);
      await sendTelegramMessage("✅ ممتاز. الآن أرسل **كلمة المرور** لحساب صاحب المتجر:");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_PASSWORD") {
      state.data.password = text;
      state.step = "WAITING_NAME";
      await saveBotState(state);
      await sendTelegramMessage("✅ الآن أرسل **اسم المتجر** (مثال: قصر الشام):");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_NAME") {
      state.data.storeName = text;
      state.step = "WAITING_ADDRESS";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل **عنوان المتجر**:");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_ADDRESS") {
      state.data.address = text;
      state.step = "WAITING_PHONE";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل **رقم الهاتف الأساسي**:");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_PHONE") {
      state.data.phone = text;
      state.step = "WAITING_WHATSAPP";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل **رقم الواتساب** (مع رمز الدولة، مثال: 2010...):");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_WHATSAPP") {
      state.data.whatsapp = text;
      state.step = "WAITING_COLOR";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل **اللون الأساسي** للمتجر (Hex Code) مثل: #ff0000\n(أو اكتب 'تخطي' لاستخدام اللون الافتراضي)");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_COLOR") {
      state.data.color = text === "تخطي" ? "#000000" : text;
      state.step = "WAITING_LOGO";
      await saveBotState(state);
      await sendTelegramMessage("✅ أخيراً، أرسل **صورة الشعار (Logo)** للمتجر:\n(أو اكتب 'تخطي')");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_LOGO") {
      let logoUrl = null;
      
      if (photo && photo.length > 0) {
        // Here we could technically download the photo from Telegram and upload to Cloudinary.
        // For simplicity in this step without complex file streams, we can acknowledge it.
        // Actually, Telegram bot API gives a file_id. We need an extra request to get the URL.
        const fileId = photo[photo.length - 1].file_id;
        try {
          const token = process.env.TELEGRAM_BOT_TOKEN;
          const fileRes = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`);
          const fileData = await fileRes.json();
          if (fileData.ok) {
            logoUrl = `https://api.telegram.org/file/bot${token}/${fileData.result.file_path}`;
          }
        } catch (e) {
          console.error(e);
        }
      } else if (text !== "تخطي") {
        await sendTelegramMessage("❌ يرجى إرسال صورة أو كتابة 'تخطي'.");
        return NextResponse.json({ success: true });
      }

      state.data.logo = logoUrl;
      
      // FINALIZE CREATION
      await sendTelegramMessage("⏳ جاري إنشاء المتجر، يرجى الانتظار...");
      
      try {
        const userData = { 
          name: state.data.storeName, 
          email: state.data.email, 
          password: state.data.password, 
          phone: state.data.phone 
        };
        
        // This creates user, store, plan, etc.
        const createdUser = await createUserWithStore(userData, true, null);
        
        // Update the created store with the extra details
        const store = await prisma.store.findUnique({ where: { userId: createdUser.id } });
        if (store) {
          await prisma.store.update({
            where: { id: store.id },
            data: {
              address: state.data.address,
              whatsappNumber: state.data.whatsapp,
              primaryColor: state.data.color !== "#000000" ? state.data.color : null,
              logo: state.data.logo,
            }
          });
        }

        await sendTelegramMessage(`🎉 <b>تم إنشاء المتجر وتحديث بياناته بنجاح!</b>\n\nاسم المتجر: ${state.data.storeName}\nالإيميل: ${state.data.email}\nرابط المتجر (مبدئي): https://${store?.subdomain}.almenu.pro`);
      } catch (err: any) {
        await sendTelegramMessage(`❌ <b>فشل إنشاء المتجر:</b> ${err.message}`);
      }

      // Reset state
      await saveBotState({ step: "IDLE", data: {} });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return NextResponse.json({ success: true });
  }
}
