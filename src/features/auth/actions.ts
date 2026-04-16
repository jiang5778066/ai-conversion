"use server";

import { redirect } from "next/navigation";

import { normalizeEmailAddress } from "./credentials";
import type { LocaleCode } from "../i18n/types";
import {
  hasSupabaseAdminEnv,
  hasSupabasePublicEnv,
  shouldUseDevAutoConfirmSignup
} from "../supabase/env";
import type { PlanId } from "../tools/types";
import { createSupabaseAdminClient } from "../supabase/admin";
import { createSupabaseServerClient } from "../supabase/server";

function buildSignInRedirect(locale: LocaleCode, field: "error" | "message", value: string) {
  return `/${locale}/signin?${field}=${encodeURIComponent(value)}`;
}

function readCredential(formData: FormData, key: "email" | "password"): string {
  const value = String(formData.get(key) ?? "").trim();

  return key === "email" ? normalizeEmailAddress(value) : value;
}

function redirectWhenSupabaseUnavailable(locale: LocaleCode) {
  redirect(
    buildSignInRedirect(locale, "error", "Supabase 环境变量未配置，请先在 .env.local 中补齐后再使用登录功能。")
  );
}

async function signInAfterConfirmedSignUp(
  locale: LocaleCode,
  email: string,
  password: string
) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    redirect(buildSignInRedirect(locale, "error", error.message));
  }

  redirect(`/${locale}/account`);
}

async function submitDevelopmentConfirmedSignUp(
  locale: LocaleCode,
  email: string,
  password: string
) {
  if (!hasSupabaseAdminEnv()) {
    redirectWhenSupabaseUnavailable(locale);
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true
  });

  if (error) {
    const message = error.message.toLowerCase().includes("already")
      ? "该账号已存在，请直接登录。"
      : error.message;

    redirect(buildSignInRedirect(locale, "error", message));
  }

  await signInAfterConfirmedSignUp(locale, email, password);
}

export async function submitAuthAction(locale: LocaleCode, formData: FormData) {
  if (!hasSupabasePublicEnv()) {
    redirectWhenSupabaseUnavailable(locale);
  }

  const email = readCredential(formData, "email");
  const password = readCredential(formData, "password");
  const intent = String(formData.get("intent") ?? "sign-in");

  if (!email || !password) {
    redirect(buildSignInRedirect(locale, "error", "Email and password are required."));
  }

  if (intent === "sign-up") {
    if (shouldUseDevAutoConfirmSignup()) {
      await submitDevelopmentConfirmedSignUp(locale, email, password);
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });

    if (error) {
      redirect(buildSignInRedirect(locale, "error", error.message));
    }

    if (!data.session) {
      redirect(buildSignInRedirect(locale, "message", "Account created. Check your email to confirm the sign-in link."));
    }
  } else {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      redirect(buildSignInRedirect(locale, "error", error.message));
    }
  }

  redirect(`/${locale}/account`);
}

export async function signOutAction(locale: LocaleCode) {
  if (!hasSupabasePublicEnv()) {
    redirect(`/${locale}`);
  }

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(`/${locale}`);
}

export async function switchPlanAction(locale: LocaleCode, plan: PlanId) {
  if (!hasSupabasePublicEnv() || !hasSupabaseAdminEnv()) {
    redirectWhenSupabaseUnavailable(locale);
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/signin`);
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("subscriptions").upsert(
    {
      user_id: user.id,
      plan,
      status: "active",
      provider: "demo"
    },
    {
      onConflict: "user_id"
    }
  );

  if (error) {
    redirect(buildSignInRedirect(locale, "error", error.message));
  }

  redirect(`/${locale}/account/billing`);
}
