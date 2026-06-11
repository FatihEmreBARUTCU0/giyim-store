import { NextResponse } from "next/server";

import { checkRateLimit, getClientIp } from "@/app/api/_lib/rate-limit";

import { createAdminClient } from "@/app/api/_lib/supabase-admin";

import { validateEmail } from "@/lib/auth-utils";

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



export async function POST(request: Request) {

  const clientIp = getClientIp(request);

  const rateLimit = await checkRateLimit(

    `auth-dogrulama:${clientIp}`,

    3,

    15 * 60_000,

  );



  if (!rateLimit.allowed) {

    return NextResponse.json(

      { error: "Çok fazla deneme. Lütfen biraz bekleyin." },

      { status: 429 },

    );

  }



  let body: { email?: string };

  try {

    body = (await request.json()) as { email?: string };

  } catch {

    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });

  }



  const email = body.email?.trim().toLowerCase() ?? "";

  const emailError = validateEmail(email);

  if (emailError) {

    return NextResponse.json({ error: emailError }, { status: 400 });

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



  const redirectTo = getSignupRedirectUrl(getSiteOrigin());



  try {

    const existingUser = await findUserByEmail(supabase, email);



    if (!existingUser || existingUser.email_confirmed_at) {

      return NextResponse.json({

        success: true,

        message: "Eğer kayıtlı bir hesabınız varsa doğrulama maili gönderildi.",

      });

    }



    const deliveryCheck = validateEmailDelivery(email);

    if (!deliveryCheck.ok) {

      console.error(

        "[auth/dogrulama-tekrar] E-posta yapılandırması:",

        emailConfigErrorDetail(deliveryCheck.code),

      );

      return NextResponse.json(

        { error: emailConfigErrorMessage(deliveryCheck.code) },

        { status: 503 },

      );

    }



    const { data: linkData, error: linkError } =

      await supabase.auth.admin.generateLink({

        type: "invite",

        email,

        options: { redirectTo },

      });



    if (linkError || !linkData.properties.action_link) {

      console.error("[auth/dogrulama-tekrar] generateLink hatası:", linkError);

      return NextResponse.json(

        { error: "E-posta gönderilemedi. Lütfen daha sonra tekrar deneyin." },

        { status: 500 },

      );

    }



    const fullName =

      (existingUser.user_metadata?.full_name as string | undefined) ?? "Üye";



    const mailResult = await sendSignupConfirmationEmail(

      email,

      fullName,

      linkData.properties.action_link,

    );



    if (!mailResult.ok) {

      console.error("[auth/dogrulama-tekrar] Mail hatası:", mailResult.error);

      return NextResponse.json(

        { error: resolveSignupEmailError(mailResult.error) },

        { status: 503 },

      );

    }



    return NextResponse.json({ success: true });

  } catch (err) {

    console.error("[auth/dogrulama-tekrar] Beklenmeyen hata:", err);

    return NextResponse.json(

      { error: "E-posta gönderilemedi. Lütfen daha sonra tekrar deneyin." },

      { status: 500 },

    );

  }

}


