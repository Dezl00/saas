import { NextRequest, NextResponse } from "next/server";
import { createUserWithStore } from "@/app/(auth)/actions";
import { sendTelegramMessage } from "@/lib/telegram";
import { prisma } from "@/lib/prisma";
import { v2 as cloudinary } from "cloudinary";
import { slugifyArabic } from "@/lib/slugify";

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

    const MAIN_MENU = {
      keyboard: [
        [{ text: "➕ إنشاء متجر جديد" }, { text: "📊 إحصائيات النظام" }],
        [{ text: "❌ إلغاء العملية" }]
      ],
      resize_keyboard: true
    };

    const SKIP_MENU = {
      keyboard: [[{ text: "تخطي" }], [{ text: "❌ إلغاء العملية" }]],
      resize_keyboard: true,
      one_time_keyboard: true
    };

    // Global Commands
    if (text === "/start") {
      await saveBotState({ step: "IDLE", data: {} });
      await sendTelegramMessage("👋 مرحباً بك يا مدير في لوحة التحكم السريعة!\nماذا تريد أن تفعل اليوم؟", MAIN_MENU);
      return NextResponse.json({ success: true });
    }

    if (text === "/cancel" || text === "❌ إلغاء العملية" || text === "إلغاء") {
      await saveBotState({ step: "IDLE", data: {} });
      await sendTelegramMessage("✅ تم إلغاء العملية الحالية والعودة للقائمة الرئيسية.", MAIN_MENU);
      return NextResponse.json({ success: true });
    }

    if (text === "📊 إحصائيات النظام") {
      const storesCount = await prisma.store.count();
      const usersCount = await prisma.user.count();
      const activeSubs = await prisma.subscription.count({ where: { status: "ACTIVE" } });
      const trialSubs = await prisma.subscription.count({ where: { status: "TRIAL" } });
      
      const statsMsg = `📊 <b>إحصائيات النظام</b>\n\n🏪 إجمالي المتاجر: ${storesCount}\n👥 إجمالي المستخدمين: ${usersCount}\n✅ الاشتراكات المفعلة: ${activeSubs}\n⏳ الاشتراكات التجريبية: ${trialSubs}`;
      await sendTelegramMessage(statsMsg, MAIN_MENU);
      return NextResponse.json({ success: true });
    }

    const state = await getBotState();

    // Command: /newstore
    if (text === "/newstore" || text === "➕ إنشاء متجر جديد") {
      await saveBotState({ step: "WAITING_EMAIL", data: {} });
      await sendTelegramMessage("✅ لنبدأ في إنشاء المتجر خطوة بخطوة.\n\nالرجاء إدخال <b>البريد الإلكتروني</b> لصاحب المتجر:\n(أو اضغط إلغاء)", {
        keyboard: [[{ text: "❌ إلغاء العملية" }]],
        resize_keyboard: true
      });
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
      await sendTelegramMessage("✅ ممتاز. الآن أرسل <b>كلمة المرور</b> لحساب صاحب المتجر:");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_PASSWORD") {
      state.data.password = text;
      state.step = "WAITING_NAME";
      await saveBotState(state);
      await sendTelegramMessage("✅ الآن أرسل <b>اسم المتجر</b> (مثال: قصر الشام):");
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_NAME") {
      state.data.storeName = text;
      state.step = "WAITING_ADDRESS";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل <b>عنوان المتجر</b>:", SKIP_MENU);
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_ADDRESS") {
      state.data.address = text === "تخطي" ? "" : text;
      state.step = "WAITING_PHONE";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل <b>رقم الهاتف الأساسي</b>:", SKIP_MENU);
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_PHONE") {
      state.data.phone = text === "تخطي" ? "" : text;
      state.step = "WAITING_WHATSAPP";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل <b>رقم الواتساب</b> (مع رمز الدولة، مثال: 2010...):", SKIP_MENU);
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_WHATSAPP") {
      state.data.whatsapp = text === "تخطي" ? "" : text;
      state.step = "WAITING_COLOR";
      await saveBotState(state);
      await sendTelegramMessage("✅ أرسل <b>اللون الأساسي</b> للمتجر (Hex Code) مثل: #ff0000", SKIP_MENU);
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_COLOR") {
      state.data.color = text === "تخطي" ? "#000000" : text;
      state.step = "WAITING_LOGO";
      await saveBotState(state);
      await sendTelegramMessage("✅ أخيراً، أرسل <b>صورة الشعار (Logo)</b> للمتجر:", SKIP_MENU);
      return NextResponse.json({ success: true });
    }

    if (state.step === "WAITING_LOGO") {
      let logoUrl = null;
      
      if (photo && photo.length > 0) {
        const fileId = photo[photo.length - 1].file_id;
        try {
          const token = process.env.TELEGRAM_BOT_TOKEN;
          const fileRes = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${fileId}`);
          const fileData = await fileRes.json();
          if (fileData.ok) {
            const telegramFilePath = `https://api.telegram.org/file/bot${token}/${fileData.result.file_path}`;
            
            // Download the image first
            const imageRes = await fetch(telegramFilePath);
            const imageBuffer = await imageRes.arrayBuffer();
            const base64String = Buffer.from(imageBuffer).toString('base64');
            const dataUri = `data:image/jpeg;base64,${base64String}`;

            // Upload to Cloudinary
            cloudinary.config({
              cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
              api_key: process.env.CLOUDINARY_API_KEY,
              api_secret: process.env.CLOUDINARY_API_SECRET,
            });
            
            const uploadResult = await new Promise((resolve, reject) => {
              cloudinary.uploader.upload(dataUri, { folder: 'almenu' }, (error, result) => {
                if (error || !result) reject(error);
                else resolve(result);
              });
            }) as any;
            
            logoUrl = uploadResult.secure_url;
          }
        } catch (e) {
          console.error("Error uploading logo to Cloudinary:", e);
        }
      } else if (text !== "تخطي") {
        await sendTelegramMessage("❌ يرجى إرسال صورة أو كتابة 'تخطي'.");
        return NextResponse.json({ success: true });
      }

      state.data.logo = logoUrl;
      
      // FINALIZE CREATION
      await sendTelegramMessage("⏳ جاري إنشاء المتجر والروابط، يرجى الانتظار...");
      
      try {
        const userData = { 
          name: state.data.storeName, 
          email: state.data.email, 
          password: state.data.password, 
          phone: state.data.phone 
        };
        
        const createdUser = await createUserWithStore(userData, true, null);
        
        // Generate Subdomain
        let baseSubdomain = slugifyArabic(state.data.storeName);
        if (!baseSubdomain) baseSubdomain = "store";
        
        let subdomain = baseSubdomain;
        let counter = 1;
        while (await prisma.store.findUnique({ where: { subdomain } })) {
          subdomain = `${baseSubdomain}-${counter}`;
          counter++;
        }

        const store = await prisma.store.findUnique({ where: { userId: createdUser.id } });
        if (store) {
          await prisma.store.update({
            where: { id: store.id },
            data: {
              name: state.data.storeName,
              subdomain: subdomain,
              address: state.data.address,
              whatsappNumber: state.data.whatsapp,
              primaryColor: state.data.color !== "#000000" ? state.data.color : null,
              logo: state.data.logo,
              favicon: state.data.logo, // Set favicon to logo as well
            }
          });
        }

        await sendTelegramMessage(`🎉 <b>تم إنشاء المتجر بنجاح!</b>\n\nالاسم: ${state.data.storeName}\nالإيميل: ${state.data.email}\nرابط المتجر: https://${subdomain}.almenu.pro`, MAIN_MENU);
      } catch (err: any) {
        await sendTelegramMessage(`❌ <b>فشل إنشاء المتجر:</b> ${err.message}`, MAIN_MENU);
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
