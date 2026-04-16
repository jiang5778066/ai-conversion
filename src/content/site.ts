import type { LocaleCode } from "../features/i18n/types";

type MarketingCopy = {
  languageLabel: string;
  nav: {
    tools: string;
    pricing: string;
    help: string;
    moreTools: string;
    signIn: string;
    account: string;
  };
  home: {
    heroEyebrow: string;
    heroTitle: string;
    heroBody: string;
    primaryCta: string;
    secondaryCta: string;
    trustItems: string[];
    aiLabel: string;
    sectionTitle: string;
    sectionBody: string;
    pricingTitle: string;
    pricingBody: string;
    freeLabel: string;
    proLabel: string;
  };
  legal: {
    privacyTitle: string;
    privacyBody: string;
    termsTitle: string;
    termsBody: string;
    helpTitle: string;
    helpBody: string;
    contactTitle: string;
    contactBody: string;
  };
  account: {
    title: string;
    body: string;
    signInTitle: string;
    signInBody: string;
    freeButton: string;
    proButton: string;
    signOutButton: string;
    billingTitle: string;
    historyTitle: string;
  };
  pricing: {
    title: string;
    body: string;
    freeFeatures: string[];
    proFeatures: string[];
  };
  footerTagline: string;
};

export const siteCopy: Record<LocaleCode, MarketingCopy> = {
  en: {
    languageLabel: "English",
    nav: {
      tools: "Tools",
      pricing: "Pricing",
      help: "Help",
      moreTools: "More Tools",
      signIn: "Sign In",
      account: "Account"
    },
    home: {
      heroEyebrow: "Private, browser-first document workflows",
      heroTitle: "Convert, prepare, and enhance documents with calm AI power.",
      heroBody: "A multilingual document hub built for privacy-first conversions, transparent processing, and AI-enhanced next steps.",
      primaryCta: "Start with PDF to Word",
      secondaryCta: "Browse all tools",
      trustItems: [
        "Browser-first where possible",
        "Clear server-use disclosure when needed",
        "AI-enhanced workflows from day one",
        "Freemium paths for occasional and power users"
      ],
      aiLabel: "AI-enhanced workflows",
      sectionTitle: "Document tools first. Secondary utilities where they belong.",
      sectionBody: "The product stays focused on PDFs and Office workflows while keeping media tools accessible without diluting the brand.",
      pricingTitle: "Start free. Upgrade when the workflow gets heavier.",
      pricingBody: "Free handles core local tools. Pro unlocks OCR, AI follow-ups, larger limits, and richer history.",
      freeLabel: "Free",
      proLabel: "Pro"
    },
    legal: {
      privacyTitle: "Privacy",
      privacyBody: "We favor local processing by default and make server-assisted steps explicit before any upload.",
      termsTitle: "Terms",
      termsBody: "Use the launch product responsibly, respect intellectual property, and avoid unlawful document handling.",
      helpTitle: "Help",
      helpBody: "Find answers about processing modes, file limits, AI actions, and launch-stage workflows.",
      contactTitle: "Contact",
      contactBody: "Reach out for partnership, support, or early feedback on the AI-enhanced roadmap."
    },
    account: {
      title: "Your workspace",
      body: "See your current plan, history summary, and the next upgrades that unlock heavier document workflows.",
      signInTitle: "Sign in",
      signInBody: "Use your email and password to sign in, or create a new account to sync history and billing state with Supabase.",
      freeButton: "Sign in",
      proButton: "Create account",
      signOutButton: "Sign out",
      billingTitle: "Billing",
      historyTitle: "Recent history"
    },
    pricing: {
      title: "Freemium for calm power users",
      body: "Free covers the quick wins. Pro unlocks the heavier document workflows and AI enhancements.",
      freeFeatures: ["Core document tools", "Smaller limits", "1 day of history", "No OCR"],
      proFeatures: ["OCR and AI actions", "Larger file sizes", "90 days of history", "Batch-ready workflows"]
    },
    footerTagline: "Private, browser-first document tools with AI-enhanced workflows."
  },
  es: {
    languageLabel: "Español",
    nav: {
      tools: "Herramientas",
      pricing: "Precios",
      help: "Ayuda",
      moreTools: "Más herramientas",
      signIn: "Entrar",
      account: "Cuenta"
    },
    home: {
      heroEyebrow: "Flujos documentales privados y browser-first",
      heroTitle: "Convierte, prepara y mejora documentos con IA tranquila.",
      heroBody: "Un hub documental multilingüe pensado para conversiones privadas, procesos transparentes y siguientes pasos con IA.",
      primaryCta: "Empezar con PDF a Word",
      secondaryCta: "Ver todas las herramientas",
      trustItems: [
        "Browser-first cuando es posible",
        "Aviso claro cuando hace falta servidor",
        "Flujos mejorados con IA desde el día uno",
        "Ruta freemium para uso ocasional y avanzado"
      ],
      aiLabel: "Flujos mejorados con IA",
      sectionTitle: "Primero documentos. Las utilidades secundarias en su sitio.",
      sectionBody: "El producto se centra en PDFs y Office, manteniendo utilidades multimedia accesibles sin diluir la marca.",
      pricingTitle: "Empieza gratis. Mejora cuando el flujo se vuelve más pesado.",
      pricingBody: "Gratis cubre herramientas locales básicas. Pro desbloquea OCR, IA, límites mayores e historial.",
      freeLabel: "Gratis",
      proLabel: "Pro"
    },
    legal: {
      privacyTitle: "Privacidad",
      privacyBody: "Priorizamos el procesamiento local y mostramos claramente cuándo un paso necesita servidor.",
      termsTitle: "Términos",
      termsBody: "Usa el producto de forma responsable y respeta la propiedad intelectual y la legalidad documental.",
      helpTitle: "Ayuda",
      helpBody: "Encuentra respuestas sobre modos de procesamiento, límites, IA y flujos de lanzamiento.",
      contactTitle: "Contacto",
      contactBody: "Escríbenos para soporte, alianzas o feedback temprano sobre la hoja de ruta con IA."
    },
    account: {
      title: "Tu espacio",
      body: "Consulta tu plan actual, el resumen de historial y las mejoras que desbloquean flujos más potentes.",
      signInTitle: "Iniciar sesión",
      signInBody: "Usa tu correo y contraseña para entrar, o crea una cuenta nueva para sincronizar el historial y el estado de facturación con Supabase.",
      freeButton: "Entrar",
      proButton: "Crear cuenta",
      signOutButton: "Cerrar sesión",
      billingTitle: "Facturación",
      historyTitle: "Historial reciente"
    },
    pricing: {
      title: "Freemium para usuarios que quieren calma y potencia",
      body: "Gratis cubre lo rápido. Pro desbloquea los flujos más pesados y las mejoras con IA.",
      freeFeatures: ["Herramientas documentales básicas", "Límites pequeños", "1 día de historial", "Sin OCR"],
      proFeatures: ["OCR y acciones con IA", "Archivos más grandes", "90 días de historial", "Flujos listos para lote"]
    },
    footerTagline: "Herramientas documentales privadas y browser-first con flujos mejorados con IA."
  },
  ja: {
    languageLabel: "日本語",
    nav: {
      tools: "ツール",
      pricing: "料金",
      help: "ヘルプ",
      moreTools: "その他のツール",
      signIn: "サインイン",
      account: "アカウント"
    },
    home: {
      heroEyebrow: "プライベートで browser-first な文書ワークフロー",
      heroTitle: "文書を変換し、整え、AI で次の一手へ。",
      heroBody: "多言語対応の文書ハブ。プライバシー重視の変換、透明な処理、AI 強化ワークフローを備えます。",
      primaryCta: "PDF to Word から始める",
      secondaryCta: "すべてのツールを見る",
      trustItems: [
        "可能な限り browser-first",
        "サーバー利用時は明確に表示",
        "初日から AI 強化ワークフロー",
        "ライト利用からヘビーユースまでの freemium"
      ],
      aiLabel: "AI 強化ワークフロー",
      sectionTitle: "文書ツールが主役。補助ツールは補助のまま。",
      sectionBody: "PDF と Office を中心に据えつつ、メディア系ツールも控えめに利用できます。",
      pricingTitle: "まずは無料。重いフローになったら Pro。",
      pricingBody: "無料で主要なローカルツールを利用でき、Pro で OCR、AI、より大きな制限を解放します。",
      freeLabel: "Free",
      proLabel: "Pro"
    },
    legal: {
      privacyTitle: "プライバシー",
      privacyBody: "ローカル処理を優先し、サーバー補助が必要なときだけ明確に知らせます。",
      termsTitle: "利用規約",
      termsBody: "責任ある利用、知的財産の尊重、違法な文書処理の禁止を前提とします。",
      helpTitle: "ヘルプ",
      helpBody: "処理モード、制限、AI アクション、ローンチ時の挙動を確認できます。",
      contactTitle: "お問い合わせ",
      contactBody: "サポート、提携、AI ロードマップへの初期フィードバックはこちらから。"
    },
    account: {
      title: "ワークスペース",
      body: "現在のプラン、履歴の概要、次に解放される機能を確認できます。",
      signInTitle: "サインイン",
      signInBody: "メールアドレスとパスワードでサインインするか、新しいアカウントを作成して履歴と請求状態を Supabase と同期します。",
      freeButton: "サインイン",
      proButton: "アカウント作成",
      signOutButton: "サインアウト",
      billingTitle: "請求",
      historyTitle: "最近の履歴"
    },
    pricing: {
      title: "静かな強さのための freemium",
      body: "無料は軽い作業向け。Pro は OCR、AI、より重い文書フロー向けです。",
      freeFeatures: ["主要文書ツール", "小さめの制限", "1 日分の履歴", "OCR なし"],
      proFeatures: ["OCR と AI アクション", "大きなファイル", "90 日の履歴", "バッチ対応準備"]
    },
    footerTagline: "プライベートで browser-first な文書ツールに AI 強化ワークフローを。"
  },
  zh: {
    languageLabel: "中文",
    nav: {
      tools: "工具",
      pricing: "定价",
      help: "帮助",
      moreTools: "更多工具",
      signIn: "登录",
      account: "账户"
    },
    home: {
      heroEyebrow: "私密、browser-first 的文档工作流",
      heroTitle: "把文档转换、整理，再交给 AI 做下一步。",
      heroBody: "这是一个多语言文档工具站，强调私密处理、透明披露和 AI 增强工作流。",
      primaryCta: "从 PDF 转 Word 开始",
      secondaryCta: "查看所有工具",
      trustItems: [
        "能 browser-first 就优先本地处理",
        "必须走服务端时明确披露",
        "从第一天开始就有 AI 增强流程",
        "免费起步，重工作流再升级"
      ],
      aiLabel: "AI 增强工作流",
      sectionTitle: "先把文档工具做好，再把补充工具放在该在的位置。",
      sectionBody: "产品主线始终围绕 PDF 和 Office 场景，同时保留次级媒体工具入口。",
      pricingTitle: "先免费开始，流程变重时再升级。",
      pricingBody: "免费版覆盖核心本地工具，Pro 解锁 OCR、AI、历史记录和更高限制。",
      freeLabel: "Free",
      proLabel: "Pro"
    },
    legal: {
      privacyTitle: "隐私",
      privacyBody: "默认优先本地处理，只有确实需要服务端时才会明确说明。",
      termsTitle: "条款",
      termsBody: "请负责任地使用产品，尊重知识产权，并避免违法的文档处理行为。",
      helpTitle: "帮助",
      helpBody: "这里会解释处理模式、文件限制、AI 动作和首版工作流说明。",
      contactTitle: "联系",
      contactBody: "欢迎联系支持、合作，或对 AI 增强路线提出早期反馈。"
    },
    account: {
      title: "你的工作区",
      body: "查看当前计划、历史摘要，以及下一步能解锁的重度文档工作流。",
      signInTitle: "登录",
      signInBody: "使用邮箱和密码登录，或创建新账号，把历史记录和订阅状态同步到 Supabase。",
      freeButton: "登录",
      proButton: "创建账号",
      signOutButton: "退出登录",
      billingTitle: "订阅与账单",
      historyTitle: "最近历史"
    },
    pricing: {
      title: "面向高频用户的 Freemium",
      body: "免费版覆盖轻量场景，Pro 解锁更重的文档工作流和 AI 增强能力。",
      freeFeatures: ["核心文档工具", "较小文件限制", "1 天历史记录", "不含 OCR"],
      proFeatures: ["OCR 与 AI 动作", "更大文件上限", "90 天历史记录", "批量工作流能力"]
    },
    footerTagline: "私密、browser-first 的文档工具，加上 AI 增强工作流。"
  }
};

export function getSiteCopy(locale: LocaleCode) {
  return siteCopy[locale];
}
