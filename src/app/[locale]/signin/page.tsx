import { getSiteCopy } from "@/content/site";
import { submitAuthAction } from "@/features/auth/actions";
import { readAppSession } from "@/features/auth/session";
import { isSupportedLocale } from "@/features/i18n/config";
import { buildLocalizedMetadata } from "@/features/seo/metadata";
import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ error?: string; message?: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);

  return buildLocalizedMetadata({
    locale: normalizedLocale,
    path: "/signin",
    title: copy.account.signInTitle,
    description: copy.account.signInBody
  });
}

const authFieldCopy = {
  en: { email: "Email", password: "Password" },
  es: { email: "Correo", password: "Contraseña" },
  ja: { email: "メール", password: "パスワード" },
  zh: { email: "邮箱", password: "密码" }
} as const;

export default async function SignInPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const authFields = authFieldCopy[normalizedLocale];
  const query = searchParams ? await searchParams : undefined;
  const session = await readAppSession();

  if (session.userId) {
    redirect(`/${normalizedLocale}/account`);
  }

  return (
    <div className="shell auth-stack">
      <section className="auth-card">
        <span className="eyebrow">{copy.account.signInTitle}</span>
        <h1>{copy.account.title}</h1>
        <p>{copy.account.signInBody}</p>
        {query?.error ? <p className="subtle-copy">{query.error}</p> : null}
        {query?.message ? <p className="subtle-copy">{query.message}</p> : null}
        <form action={async (formData) => {
          "use server";
          await submitAuthAction(normalizedLocale, formData);
        }} className="auth-actions">
          <label>
            <span>{authFields.email}</span>
            <input name="email" required type="email" />
          </label>
          <label>
            <span>{authFields.password}</span>
            <input minLength={8} name="password" required type="password" />
          </label>
          <div className="auth-actions">
            <button className="secondary-button" name="intent" type="submit" value="sign-in">
              {copy.account.freeButton}
            </button>
            <button className="primary-button" name="intent" type="submit" value="sign-up">
              {copy.account.proButton}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
