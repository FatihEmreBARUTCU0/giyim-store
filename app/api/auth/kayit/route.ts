import { NextResponse } from "next/server";

import { checkRateLimit, getClientIp } from "@/app/api/_lib/rate-limit";

import { createAdminClient } from "@/app/api/_lib/supabase-admin";

import { validateEmail, validatePassword } from "@/lib/auth-utils";

import {

  resolveSignupEmailError,

  sendSignupConfirmationEmail,

} from "@/lib/auth-email";

import { findUserByEmail } from "@/lib/auth-users";

import {

  emailConfigErrorDetail,

  emailConfigErrorMessage,

  validateEmailDelivery,

} from "@/lib/email-config";

import { getSignupRedirectUrl, getSiteOrigin } from "@/lib/safe-redirect";

type KayitBody = {
  fullName?: string;
  email?: string;
  password?: string;
};

function getRedirectTo() {
  return getSignupRedirectUrl(getSiteOrigin());
}



export async function POST(request: Request) {

  const clientIp = getClientIp(request);

  const rateLimit = await checkRateLimit(`auth-kayit:${clientIp}`, 5, 15 * 60_000);



  if (!rateLimit.allowed) {

    return NextResponse.json(

      { error: "Çok fazla deneme. Lütfen biraz bekleyin." },

      { status: 429 },

    );

  }



  let body: KayitBody;

  try {

    body = (await request.json()) as KayitBody;

  } catch {

    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });

  }



  const fullName = body.fullName?.trim() ?? "";

  const email = body.email?.trim().toLowerCase() ?? "";

  const password = body.password ?? "";



  if (!fullName) {

    return NextResponse.json({ error: "Ad soyad zorunludur." }, { status: 400 });

  }



  const emailError = validateEmail(email);

  if (emailError) {

    return NextResponse.json({ error: emailError }, { status: 400 });

  }



  const passwordError = validatePassword(password);

  if (passwordError) {

    return NextResponse.json({ error: passwordError }, { status: 400 });

  }



  const deliveryCheck = validateEmailDelivery(email);

  if (!deliveryCheck.ok) {

    console.error(

      "[auth/kayit] E-posta yapılandırması:",

      emailConfigErrorDetail(deliveryCheck.code),

    );

    return NextResponse.json(

      { error: emailConfigErrorMessage(deliveryCheck.code) },

      { status: 503 },

    );

  }



  let supabase;

  try {

    supabase = createAdminClient();

  } catch {

    return NextResponse.json(

      { error: "Sunucu yapılandırması eksik." },

      { status: 500 },

    );

  }



  const redirectTo = getRedirectTo();



  try {

    const existingUser = await findUserByEmail(supabase, email);



    if (existingUser?.email_confirmed_at) {

      return NextResponse.json(

        { error: "Bu e-posta adresi zaten kayıtlı.", type: "exists" },

        { status: 409 },

      );

    }



    if (existingUser && !existingUser.email_confirmed_at) {

      await supabase.auth.admin.deleteUser(existingUser.id);

    }



    const { data: linkData, error: linkError } =

      await supabase.auth.admin.generateLink({

        type: "signup",

        email,

        password,

        options: {

          redirectTo,

          data: { full_name: fullName },

        },

      });



    if (linkError || !linkData.properties.action_link) {

      console.error("[auth/kayit] generateLink hatası:", linkError);

      return NextResponse.json(

        { error: "Kayıt oluşturulamadı. Lütfen daha sonra tekrar deneyin." },

        { status: 500 },

      );

    }



    const newUserId = linkData.user?.id;



    const mailResult = await sendSignupConfirmationEmail(

      email,

      fullName,

      linkData.properties.action_link,

    );



    if (!mailResult.ok) {

      console.error("[auth/kayit] Mail gönderilemedi:", mailResult.error);



      if (newUserId) {

        await supabase.auth.admin.deleteUser(newUserId).catch((deleteErr) => {

          console.error("[auth/kayit] Kullanıcı geri alınamadı:", deleteErr);

        });

      }



      return NextResponse.json(

        { error: resolveSignupEmailError(mailResult.error) },

        { status: 503 },

      );

    }



    if (newUserId) {
      await supabase
        .from("orders")
        .update({ user_id: newUserId })
        .eq("customer_email", email)
        .is("user_id", null)
        .in("status", ["paid", "pending", "shipped", "delivered"]);
    }

    return NextResponse.json({
      success: true,
      type: existingUser ? "resent" : "new",
      email,
    });

  } catch (err) {

    console.error("[auth/kayit] Beklenmeyen hata:", err);

    return NextResponse.json(

      { error: "Kayıt oluşturulamadı. Lütfen daha sonra tekrar deneyin." },

      { status: 500 },

    );

  }

}


