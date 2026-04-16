import type { LocaleCode } from "../i18n/types";
import type { ProcessingDisclosure, ToolCopy, ToolDefinition } from "./types";

const supportedLocales: LocaleCode[] = ["en", "es", "ja", "zh"];

type ToolTextSeed = {
  title: string;
  eyebrow: string;
  description: string;
  heroTitle: string;
  heroBody: string;
  benefits: string[];
  faqs: Array<{ question: string; answer: string }>;
};

function buildToolCopy(seed: Record<LocaleCode, ToolTextSeed>): Record<LocaleCode, ToolCopy> {
  return {
    en: {
      ...seed.en,
      seoTitle: `${seed.en.title} | AI Conversion Hub`,
      seoDescription: seed.en.description
    },
    es: {
      ...seed.es,
      seoTitle: `${seed.es.title} | AI Conversion Hub`,
      seoDescription: seed.es.description
    },
    ja: {
      ...seed.ja,
      seoTitle: `${seed.ja.title} | AI Conversion Hub`,
      seoDescription: seed.ja.description
    },
    zh: {
      ...seed.zh,
      seoTitle: `${seed.zh.title} | AI Conversion Hub`,
      seoDescription: seed.zh.description
    }
  };
}

function createTool(definition: Omit<ToolDefinition, "supportedLocales">): ToolDefinition {
  return {
    ...definition,
    supportedLocales
  };
}

function createProcessing(
  mode: ProcessingDisclosure["mode"],
  uploadRequired: boolean,
  acknowledgementRequired: boolean,
  copy: ProcessingDisclosure["copy"]
): ProcessingDisclosure {
  return {
    mode,
    uploadRequired,
    acknowledgementRequired,
    copy
  };
}

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  createTool({
    id: "pdf-to-word",
    slug: "pdf-to-word",
    category: "document",
    isPrimary: true,
    accepts: ["application/pdf", ".pdf"],
    outputs: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    processing: createProcessing("server", true, true, {
      en: {
        retentionSummary: "Temporary high-fidelity processing with automatic cleanup after conversion.",
        privacyMessage: "This conversion uses automatic high-fidelity hybrid rendering. Complex or scanned pages may be preserved as page-faithful content."
      },
      es: {
        retentionSummary: "Procesamiento temporal de alta fidelidad con limpieza automática después de convertir.",
        privacyMessage: "Esta conversión usa renderizado híbrido automático de alta fidelidad. Las páginas complejas o escaneadas pueden conservarse como contenido fiel a la página."
      },
      ja: {
        retentionSummary: "高保真の一時処理データは変換後に自動削除されます。",
        privacyMessage: "この変換は自動の高保真ハイブリッド処理を使います。複雑なページやスキャンページは紙面に忠実な内容として保持される場合があります。"
      },
      zh: {
        retentionSummary: "转换会经过高保真临时处理，并在完成后自动清理。",
        privacyMessage: "这个转换会自动使用服务端高保真混合渲染。复杂页或扫描页可能会以忠实页面外观的形式保留在 Word 中。"
      }
    }),
    aiActions: ["summarize-document", "translate-document"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 2,
    relatedToolSlugs: ["word-to-pdf", "ocr-pdf", "sign-pdf"],
    copy: buildToolCopy({
      en: {
        title: "PDF to Word",
        eyebrow: "Editable output",
        description: "Turn PDFs into editable Word documents with privacy-conscious processing and optional AI follow-ups.",
        heroTitle: "Convert PDFs into editable Word files.",
        heroBody: "Use browser-first workflows where possible, with clear disclosure when server rendering is required.",
        benefits: ["Layout-aware output", "AI-ready follow-up actions", "Upgrade only when the workflow gets heavier"],
        faqs: [
          { question: "Is this processed in my browser?", answer: "Not always. This conversion requires server rendering for document fidelity." },
          { question: "Can I summarize the result with AI?", answer: "Yes, Pro unlocks summarize and translate follow-up actions." }
        ]
      },
      es: {
        title: "PDF a Word",
        eyebrow: "Salida editable",
        description: "Convierte PDFs en documentos de Word editables con procesamiento consciente de la privacidad y acciones con IA.",
        heroTitle: "Convierte PDFs en archivos Word editables.",
        heroBody: "Usa flujos browser-first cuando sea posible, con aviso claro cuando hace falta renderizado en servidor.",
        benefits: ["Salida con fidelidad de diseño", "Acciones posteriores con IA", "Actualiza solo cuando el flujo lo necesite"],
        faqs: [
          { question: "¿Se procesa en mi navegador?", answer: "No siempre. Esta conversión necesita renderizado en servidor para mantener el formato." },
          { question: "¿Puedo resumir el resultado con IA?", answer: "Sí. Pro desbloquea resumen y traducción como acciones posteriores." }
        ]
      },
      ja: {
        title: "PDF to Word",
        eyebrow: "編集可能な出力",
        description: "プライバシーに配慮した処理と AI 拡張で PDF を編集可能な Word に変換します。",
        heroTitle: "PDF を編集できる Word に変換。",
        heroBody: "可能な限り browser-first で処理し、サーバー処理が必要な場合は明確に表示します。",
        benefits: ["レイアウトを意識した出力", "AI 連携アクション", "重い作業だけアップグレード"],
        faqs: [
          { question: "ブラウザー内で処理されますか？", answer: "常にではありません。レイアウト保持のためサーバー処理が必要です。" },
          { question: "AI で要約できますか？", answer: "はい。Pro で要約と翻訳が使えます。" }
        ]
      },
      zh: {
        title: "PDF 转 Word",
        eyebrow: "可编辑输出",
        description: "将 PDF 转成可编辑 Word，并在需要时衔接 AI 增强流程，同时明确隐私处理方式。",
        heroTitle: "把 PDF 转成可编辑的 Word。",
        heroBody: "能本地处理时优先本地处理，必须走服务端时会清楚披露。",
        benefits: ["更注重版式保留", "支持 AI 后续动作", "只有更重流程才需要升级"],
        faqs: [
          { question: "是在浏览器里处理吗？", answer: "不一定。为了更好的版式还原，这个工具需要服务端渲染。" },
          { question: "可以继续做 AI 摘要吗？", answer: "可以，Pro 会解锁摘要和翻译动作。" }
        ]
      }
    })
  }),
  createTool({
    id: "word-to-pdf",
    slug: "word-to-pdf",
    category: "document",
    isPrimary: true,
    accepts: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".docx"],
    outputs: ["application/pdf"],
    processing: createProcessing("server", true, true, {
      en: {
        retentionSummary: "Files are processed transiently and removed after the job completes.",
        privacyMessage: "Server-assisted conversion is required for Word rendering fidelity."
      },
      es: {
        retentionSummary: "Los archivos se procesan temporalmente y se eliminan después del trabajo.",
        privacyMessage: "La conversión asistida por servidor es necesaria para mantener la fidelidad de Word."
      },
      ja: {
        retentionSummary: "処理データはジョブ完了後に削除されます。",
        privacyMessage: "Word の再現性のためにサーバー補助変換が必要です。"
      },
      zh: {
        retentionSummary: "文件会临时处理，并在任务完成后移除。",
        privacyMessage: "为了保持 Word 渲染质量，这个转换需要服务端辅助。"
      }
    }),
    aiActions: ["suggest-next-step", "translate-document"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 2,
    relatedToolSlugs: ["pdf-to-word", "sign-pdf", "compress-pdf"],
    copy: buildToolCopy({
      en: {
        title: "Word to PDF",
        eyebrow: "Polished export",
        description: "Convert DOCX files into share-ready PDFs and continue with AI-enhanced follow-up workflows.",
        heroTitle: "Export Word files into share-ready PDFs.",
        heroBody: "A calm, trustworthy flow for documents that need polished output and clear privacy disclosure.",
        benefits: ["Reliable PDF export", "Fits sign and compress workflows", "AI suggestions after conversion"],
        faqs: [
          { question: "Why is this server-assisted?", answer: "Word rendering needs server-side fidelity for most real-world documents." },
          { question: "What can AI do next?", answer: "You can translate or get next-step recommendations after export." }
        ]
      },
      es: {
        title: "Word a PDF",
        eyebrow: "Exportación pulida",
        description: "Convierte archivos DOCX en PDFs listos para compartir y continúa con flujos mejorados con IA.",
        heroTitle: "Exporta Word a PDF listo para compartir.",
        heroBody: "Un flujo confiable y claro para documentos que necesitan una salida pulida.",
        benefits: ["Exportación PDF fiable", "Encaja con firma y compresión", "Sugerencias con IA después de convertir"],
        faqs: [
          { question: "¿Por qué usa servidor?", answer: "La fidelidad de Word requiere renderizado del lado del servidor en la mayoría de casos." },
          { question: "¿Qué puede hacer la IA después?", answer: "Puedes traducir el documento o recibir sugerencias del siguiente paso." }
        ]
      },
      ja: {
        title: "Word to PDF",
        eyebrow: "整った書き出し",
        description: "DOCX を共有しやすい PDF に変換し、そのまま AI 強化ワークフローへ進めます。",
        heroTitle: "Word を共有向け PDF に変換。",
        heroBody: "見た目の品質とプライバシー説明を両立した落ち着いた変換体験です。",
        benefits: ["安定した PDF 出力", "署名や圧縮につなげやすい", "変換後の AI 提案"],
        faqs: [
          { question: "なぜサーバー処理ですか？", answer: "Word の実用的なレイアウト再現にはサーバー側の処理が必要です。" },
          { question: "AI は何ができますか？", answer: "翻訳や次に行うべき作業の提案ができます。" }
        ]
      },
      zh: {
        title: "Word 转 PDF",
        eyebrow: "更适合分享的导出",
        description: "将 DOCX 转成便于分享的 PDF，并继续进入 AI 增强工作流。",
        heroTitle: "把 Word 导出成适合分享的 PDF。",
        heroBody: "兼顾输出质量与隐私披露的稳妥流程。",
        benefits: ["更稳定的 PDF 输出", "方便继续签署或压缩", "转换后可衔接 AI 建议"],
        faqs: [
          { question: "为什么需要服务端处理？", answer: "大多数 Word 文档想保留版式，都需要服务端渲染。" },
          { question: "之后 AI 能做什么？", answer: "可以翻译，也可以给出下一步处理建议。" }
        ]
      }
    })
  }),
  createTool({
    id: "merge-pdf",
    slug: "merge-pdf",
    category: "document",
    isPrimary: true,
    accepts: ["application/pdf", ".pdf"],
    outputs: ["application/pdf"],
    processing: createProcessing("local", false, false, {
      en: {
        retentionSummary: "Files stay on your device for local PDF merging.",
        privacyMessage: "This tool runs entirely in your browser."
      },
      es: {
        retentionSummary: "Los archivos permanecen en tu dispositivo para unir PDFs localmente.",
        privacyMessage: "Esta herramienta funciona completamente en tu navegador."
      },
      ja: {
        retentionSummary: "PDF 結合は端末内で完結し、ファイルはそのまま保持されます。",
        privacyMessage: "このツールは完全にブラウザー内で動作します。"
      },
      zh: {
        retentionSummary: "PDF 合并会在你的设备上本地完成，文件不会离开本机。",
        privacyMessage: "这个工具完全运行在浏览器里。"
      }
    }),
    aiActions: ["suggest-next-step"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 5,
    relatedToolSlugs: ["split-pdf", "sign-pdf", "compress-pdf"],
    copy: buildToolCopy({
      en: {
        title: "Merge PDF",
        eyebrow: "Browser-first",
        description: "Combine multiple PDFs locally in your browser and keep the merged document on your device.",
        heroTitle: "Merge PDFs without uploading them.",
        heroBody: "A local-first workflow that feels instant, private, and ready for the next document step.",
        benefits: ["Runs locally", "No upload for supported files", "Ideal for quick document assembly"],
        faqs: [
          { question: "Are my files uploaded?", answer: "No. Merge PDF runs entirely in your browser." },
          { question: "What can I do after merging?", answer: "Use AI next-step suggestions or continue to sign and compress." }
        ]
      },
      es: {
        title: "Unir PDF",
        eyebrow: "Browser-first",
        description: "Combina varios PDFs localmente en tu navegador y conserva el archivo en tu dispositivo.",
        heroTitle: "Une PDFs sin subirlos.",
        heroBody: "Un flujo local-first que se siente rápido, privado y listo para el siguiente paso.",
        benefits: ["Corre localmente", "Sin subida para archivos compatibles", "Ideal para unir documentos rápido"],
        faqs: [
          { question: "¿Se suben mis archivos?", answer: "No. Unir PDF funciona completamente en tu navegador." },
          { question: "¿Qué sigue después de unir?", answer: "Puedes pedir sugerencias con IA o continuar con firma y compresión." }
        ]
      },
      ja: {
        title: "Merge PDF",
        eyebrow: "Browser-first",
        description: "複数の PDF をブラウザー内で結合し、完成ファイルを端末に保持します。",
        heroTitle: "アップロードなしで PDF を結合。",
        heroBody: "すばやく、プライベートで、次の作業にもつなげやすいローカル体験です。",
        benefits: ["ローカルで実行", "対応ファイルはアップロード不要", "すぐに文書をまとめられる"],
        faqs: [
          { question: "ファイルはアップロードされますか？", answer: "いいえ。完全にブラウザー内で処理されます。" },
          { question: "結合後は何ができますか？", answer: "AI の次ステップ提案や署名・圧縮に進めます。" }
        ]
      },
      zh: {
        title: "合并 PDF",
        eyebrow: "Browser-first",
        description: "在浏览器本地合并多个 PDF，结果文件仍留在你的设备上。",
        heroTitle: "不上传也能合并 PDF。",
        heroBody: "快速、私密，而且很适合继续进入下一步文档流程。",
        benefits: ["本地运行", "支持文件无需上传", "适合快速整理文档"],
        faqs: [
          { question: "文件会上传吗？", answer: "不会，合并 PDF 完全在浏览器中完成。" },
          { question: "合并后还能做什么？", answer: "可以使用 AI 下一步建议，或者继续签署、压缩。" }
        ]
      }
    })
  }),
  createTool({
    id: "split-pdf",
    slug: "split-pdf",
    category: "document",
    isPrimary: true,
    accepts: ["application/pdf", ".pdf"],
    outputs: ["application/zip"],
    processing: createProcessing("local", false, false, {
      en: {
        retentionSummary: "Split pages locally and download a ZIP bundle.",
        privacyMessage: "Page splitting runs on your device."
      },
      es: {
        retentionSummary: "Divide páginas localmente y descarga un paquete ZIP.",
        privacyMessage: "La división de páginas se realiza en tu dispositivo."
      },
      ja: {
        retentionSummary: "ページ分割はローカルで実行され、ZIP でダウンロードできます。",
        privacyMessage: "ページ分割は端末上で処理されます。"
      },
      zh: {
        retentionSummary: "拆分页会在本地完成，并以 ZIP 打包下载。",
        privacyMessage: "拆分页处理在你的设备上执行。"
      }
    }),
    aiActions: ["suggest-next-step"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 5,
    relatedToolSlugs: ["merge-pdf", "pdf-to-jpg", "compress-pdf"],
    copy: buildToolCopy({
      en: {
        title: "Split PDF",
        eyebrow: "Page-by-page export",
        description: "Break a PDF into page-level files locally and keep control over the output bundle.",
        heroTitle: "Split a PDF into separate pages.",
        heroBody: "Local-first page extraction for contracts, reports, and selective sharing.",
        benefits: ["Local page extraction", "Download pages as a ZIP", "No upload for supported files"],
        faqs: [
          { question: "How are the pages delivered?", answer: "Each page is generated locally and bundled into a ZIP download." },
          { question: "Do I need an account?", answer: "No. Free users can split supported PDFs without logging in." }
        ]
      },
      es: {
        title: "Dividir PDF",
        eyebrow: "Exportación por página",
        description: "Divide un PDF en archivos por página localmente y conserva el control del paquete final.",
        heroTitle: "Divide un PDF en páginas separadas.",
        heroBody: "Extracción local para contratos, reportes y compartición selectiva.",
        benefits: ["Extracción local", "Descarga páginas en ZIP", "Sin subida para archivos compatibles"],
        faqs: [
          { question: "¿Cómo recibo las páginas?", answer: "Cada página se genera localmente y se entrega en un ZIP." },
          { question: "¿Necesito cuenta?", answer: "No. Los usuarios gratuitos pueden dividir PDFs compatibles sin iniciar sesión." }
        ]
      },
      ja: {
        title: "Split PDF",
        eyebrow: "ページ単位で書き出し",
        description: "PDF をページごとに分割し、ZIP として端末に保存します。",
        heroTitle: "PDF をページごとに分割。",
        heroBody: "契約書やレポートの一部共有に向いたローカル抽出です。",
        benefits: ["ローカル抽出", "ZIP でまとめて保存", "対応ファイルはアップロード不要"],
        faqs: [
          { question: "ページはどう渡されますか？", answer: "各ページをローカル生成し、ZIP にまとめてダウンロードします。" },
          { question: "アカウントは必要ですか？", answer: "不要です。対応 PDF ならログインなしで利用できます。" }
        ]
      },
      zh: {
        title: "拆分 PDF",
        eyebrow: "按页导出",
        description: "在本地将 PDF 拆成单页文件，并打包下载。",
        heroTitle: "把 PDF 按页面拆开。",
        heroBody: "适合合同、报告和按页分享的本地提取流程。",
        benefits: ["本地拆分页面", "以 ZIP 打包下载", "支持文件无需上传"],
        faqs: [
          { question: "拆分后的页面怎么拿到？", answer: "每一页都会在本地生成，并打包成 ZIP 下载。" },
          { question: "需要登录吗？", answer: "不需要，免费用户也能直接拆分支持的 PDF。" }
        ]
      }
    })
  }),
  createTool({
    id: "compress-pdf",
    slug: "compress-pdf",
    category: "document",
    isPrimary: true,
    accepts: ["application/pdf", ".pdf"],
    outputs: ["application/pdf"],
    processing: createProcessing("hybrid", true, true, {
      en: {
        retentionSummary: "Compression may use server optimization for stronger size reduction.",
        privacyMessage: "Small files may be optimized locally; stronger compression can require server assist."
      },
      es: {
        retentionSummary: "La compresión puede usar optimización en servidor para reducir más el tamaño.",
        privacyMessage: "Los archivos pequeños pueden optimizarse localmente; una compresión más fuerte puede requerir servidor."
      },
      ja: {
        retentionSummary: "より強い圧縮ではサーバー最適化を使う場合があります。",
        privacyMessage: "小さなファイルはローカル最適化できますが、強い圧縮にはサーバー補助が必要な場合があります。"
      },
      zh: {
        retentionSummary: "更强的压缩可能会调用服务端优化来进一步减小体积。",
        privacyMessage: "小文件可能在本地优化，更强压缩则可能需要服务端辅助。"
      }
    }),
    aiActions: ["suggest-next-step"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 3,
    relatedToolSlugs: ["merge-pdf", "sign-pdf", "pdf-to-jpg"],
    copy: buildToolCopy({
      en: {
        title: "Compress PDF",
        eyebrow: "Smaller shareable files",
        description: "Reduce PDF file sizes with clear disclosure about local and server-assisted optimization paths.",
        heroTitle: "Compress PDFs with transparent privacy controls.",
        heroBody: "Choose a lighter document workflow without guessing where your file is processed.",
        benefits: ["Transparent processing path", "Prepared for email and upload limits", "Pairs well with sign and share workflows"],
        faqs: [
          { question: "Is compression always local?", answer: "No. Stronger compression can require server optimization and will always be disclosed." },
          { question: "Can free users use it?", answer: "Yes, with lighter limits than Pro." }
        ]
      },
      es: {
        title: "Comprimir PDF",
        eyebrow: "Archivos más ligeros",
        description: "Reduce el tamaño de tus PDFs con claridad sobre cuándo el procesamiento es local o asistido por servidor.",
        heroTitle: "Comprime PDFs con controles de privacidad claros.",
        heroBody: "Elige un flujo más ligero sin adivinar dónde se procesa el archivo.",
        benefits: ["Ruta de procesamiento transparente", "Ideal para correo y límites de subida", "Encaja con firma y compartición"],
        faqs: [
          { question: "¿Siempre es local?", answer: "No. La compresión más agresiva puede requerir optimización en servidor y se avisará claramente." },
          { question: "¿Es gratis?", answer: "Sí, con límites más bajos que Pro." }
        ]
      },
      ja: {
        title: "Compress PDF",
        eyebrow: "共有しやすい軽量化",
        description: "ローカル処理とサーバー補助の違いを明示しながら PDF を軽量化します。",
        heroTitle: "処理場所を明示して PDF を圧縮。",
        heroBody: "どこで処理されるかを曖昧にせず、共有しやすいサイズへ整えます。",
        benefits: ["透明な処理経路", "メールやアップロード制限に対応", "署名や共有前の整形に便利"],
        faqs: [
          { question: "常にローカルですか？", answer: "いいえ。強めの圧縮ではサーバー最適化が必要になることがあります。" },
          { question: "無料で使えますか？", answer: "はい。ただし Pro より低い制限です。" }
        ]
      },
      zh: {
        title: "压缩 PDF",
        eyebrow: "更小更易分享",
        description: "在明确本地或服务端处理方式的前提下压缩 PDF 体积。",
        heroTitle: "透明披露处理方式的 PDF 压缩。",
        heroBody: "不必猜测文件在哪里处理，就能准备出更适合上传和发送的版本。",
        benefits: ["处理路径透明", "适合邮件与上传限制", "适合签署前后衔接使用"],
        faqs: [
          { question: "压缩一定是本地的吗？", answer: "不是，更强压缩可能需要服务端优化，并且会明确告知。" },
          { question: "免费能用吗？", answer: "可以，但额度比 Pro 更低。" }
        ]
      }
    })
  }),
  createTool({
    id: "sign-pdf",
    slug: "sign-pdf",
    category: "document",
    isPrimary: true,
    accepts: ["application/pdf", ".pdf"],
    outputs: ["application/pdf"],
    processing: createProcessing("local", false, false, {
      en: {
        retentionSummary: "Signature placement and export stay on your device.",
        privacyMessage: "This signing flow runs entirely in your browser."
      },
      es: {
        retentionSummary: "La colocación de firma y la exportación permanecen en tu dispositivo.",
        privacyMessage: "Este flujo de firma funciona completamente en tu navegador."
      },
      ja: {
        retentionSummary: "署名配置も出力も端末上で完結します。",
        privacyMessage: "この署名フローは完全にブラウザー内で動作します。"
      },
      zh: {
        retentionSummary: "签名放置和导出都保留在你的设备上。",
        privacyMessage: "这个签署流程完全在浏览器中运行。"
      }
    }),
    aiActions: ["suggest-next-step"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 3,
    relatedToolSlugs: ["word-to-pdf", "merge-pdf", "compress-pdf"],
    copy: buildToolCopy({
      en: {
        title: "Sign PDF",
        eyebrow: "Browser signing",
        description: "Draw, save, and reuse handwritten signatures in your browser, then place them on any PDF page without uploading the file.",
        heroTitle: "Sign a PDF without uploading it.",
        heroBody: "A browser-first signing flow with reusable signatures and precise placement for real document handoff.",
        benefits: ["Handwritten signatures in-browser", "Save multiple signatures for reuse", "Place signatures on any page"],
        faqs: [
          { question: "Is this a local signing flow?", answer: "Yes. Signature placement and export happen in the browser." },
          { question: "Can I reuse signatures later?", answer: "Yes. Saved signatures stay in your browser so you can reuse them on later documents." }
        ]
      },
      es: {
        title: "Firmar PDF",
        eyebrow: "Firma en navegador",
        description: "Dibuja, guarda y reutiliza firmas manuscritas en tu navegador y colócalas en cualquier página del PDF sin subir el archivo.",
        heroTitle: "Firma un PDF sin subirlo.",
        heroBody: "Un flujo browser-first con firmas reutilizables y colocación precisa para documentos reales.",
        benefits: ["Firmas manuscritas en el navegador", "Guarda varias firmas para reutilizarlas", "Coloca la firma en cualquier página"],
        faqs: [
          { question: "¿La firma es local?", answer: "Sí. La colocación y exportación se realizan en el navegador." },
          { question: "¿Puedo reutilizar firmas más tarde?", answer: "Sí. Las firmas guardadas permanecen en tu navegador para reutilizarlas con otros documentos." }
        ]
      },
      ja: {
        title: "Sign PDF",
        eyebrow: "ブラウザー署名",
        description: "ブラウザー内で手書き署名を作成・保存・再利用し、PDF の任意ページへ配置できます。",
        heroTitle: "アップロードせずに PDF へ署名。",
        heroBody: "再利用できる署名と細かな配置に対応した browser-first の署名フローです。",
        benefits: ["ブラウザー内で手書き署名", "複数署名を保存して再利用", "任意ページへ配置可能"],
        faqs: [
          { question: "ローカル署名ですか？", answer: "はい。署名の配置も出力もブラウザー内で行われます。" },
          { question: "後で同じ署名を再利用できますか？", answer: "はい。保存した署名はブラウザー内に保持され、後続の文書でも再利用できます。" }
        ]
      },
      zh: {
        title: "签署 PDF",
        eyebrow: "浏览器内签署",
        description: "直接在浏览器里手写、保存并复用多个签名，再把它们放到 PDF 任意页面的任意位置。",
        heroTitle: "不上传也能签 PDF。",
        heroBody: "一个真正可用的 browser-first 本地签署流程，支持复用签名和精确放置。",
        benefits: ["浏览器内手写签名", "可维护多个签名并复用", "可放到任意页任意位置"],
        faqs: [
          { question: "这是本地签署吗？", answer: "是的，签名放置和导出都发生在浏览器里。" },
          { question: "以后还能直接复用签名吗？", answer: "可以，保存后的签名会留在当前浏览器里，后面可以继续直接使用。" }
        ]
      }
    })
  }),
  createTool({
    id: "ocr-pdf",
    slug: "ocr-pdf",
    category: "document",
    isPrimary: true,
    accepts: ["application/pdf", ".pdf"],
    outputs: ["text/plain"],
    processing: createProcessing("local", false, false, {
      en: {
        retentionSummary: "OCR runs in your browser and downloads official OCR resources only when needed.",
        privacyMessage: "This OCR flow keeps document content on-device and performs recognition locally in your browser."
      },
      es: {
        retentionSummary: "El OCR se ejecuta en tu navegador y solo descarga recursos oficiales cuando hace falta.",
        privacyMessage: "Este flujo OCR mantiene el contenido en tu dispositivo y reconoce el texto localmente en el navegador."
      },
      ja: {
        retentionSummary: "OCR はブラウザー内で実行され、必要なときだけ公式 OCR リソースを取得します。",
        privacyMessage: "この OCR フローは文書内容を端末上に保持し、ブラウザー内でローカル認識します。"
      },
      zh: {
        retentionSummary: "OCR 会在浏览器里本地运行，只在需要时下载官方 OCR 资源。",
        privacyMessage: "这个 OCR 流程会把文档内容保留在本机，并在浏览器里完成本地识别。"
      }
    }),
    aiActions: ["clean-up-ocr", "summarize-document", "translate-document"],
    requiresPlan: "pro",
    maxAnonymousExecutionsPerDay: 0,
    relatedToolSlugs: ["pdf-to-word", "pdf-to-jpg", "compress-pdf"],
    copy: buildToolCopy({
      en: {
        title: "OCR PDF",
        eyebrow: "AI-enhanced extraction",
        description: "Extract real text from selected PDF pages, then continue into AI-enhanced summarize and translate workflows.",
        heroTitle: "Extract text from selected PDF pages.",
        heroBody: "Choose the pages you want, run OCR locally in your browser when needed, and continue into AI-enhanced follow-up actions.",
        benefits: ["Page-range extraction", "Browser-first OCR fallback", "AI-enhanced summarize and translate next"],
        faqs: [
          { question: "Why is OCR Pro-only?", answer: "OCR requires heavier compute and is reserved for Pro in V1." },
          { question: "What happens with image-only scanned pages?", answer: "The browser falls back to local OCR for those pages and keeps the document content on-device." }
        ]
      },
      es: {
        title: "OCR PDF",
        eyebrow: "Extracción con IA",
        description: "Extrae texto real de páginas concretas del PDF y continúa con resumen o traducción mejorados con IA.",
        heroTitle: "Extrae texto de las páginas que elijas.",
        heroBody: "Elige páginas concretas, ejecuta OCR local en el navegador cuando haga falta y continúa con acciones AI-enhanced.",
        benefits: ["Extracción por rango de páginas", "OCR browser-first", "Resumen y traducción después"],
        faqs: [
          { question: "¿Por qué OCR es solo Pro?", answer: "OCR requiere más cómputo y queda reservado para Pro en la V1." },
          { question: "¿Qué pasa con las páginas escaneadas solo como imagen?", answer: "El navegador usa OCR local para esas páginas y mantiene el contenido del documento en tu dispositivo." }
        ]
      },
      ja: {
        title: "OCR PDF",
        eyebrow: "AI 強化抽出",
        description: "選択した PDF ページから実際のテキストを抽出し、AI 強化の要約や翻訳へつなげます。",
        heroTitle: "必要なページだけ文字を抽出。",
        heroBody: "ページを選び、必要なページではブラウザー内 OCR を走らせ、そのまま AI 強化の後続アクションへ進めます。",
        benefits: ["ページ範囲を選択可能", "browser-first OCR", "要約・翻訳へ接続"],
        faqs: [
          { question: "なぜ Pro 限定ですか？", answer: "OCR は計算負荷が高いため、V1 では Pro 限定です。" },
          { question: "画像だけのスキャンページはどうなりますか？", answer: "そのページではブラウザー内のローカル OCR を使い、文書内容は端末上に保持されます。" }
        ]
      },
      zh: {
        title: "OCR PDF",
        eyebrow: "AI 增强提取",
        description: "从你选择的 PDF 页面里提取真实文本，然后继续进入摘要、翻译等 AI-enhanced 工作流。",
        heroTitle: "按页提取 PDF 文本。",
        heroBody: "先选择需要的页码，必要时在浏览器里本地执行 OCR，再继续进入 AI 增强后续动作。",
        benefits: ["支持页码范围提取", "浏览器本地 OCR 回退", "可继续摘要和翻译"],
        faqs: [
          { question: "为什么 OCR 只对 Pro 开放？", answer: "OCR 计算更重，所以 V1 先作为 Pro 权益提供。" },
          { question: "如果是纯图片扫描页怎么办？", answer: "这些页面会回退到浏览器本地 OCR，文档内容仍然保留在你的设备上。" }
        ]
      }
    })
  }),
  createTool({
    id: "jpg-to-pdf",
    slug: "jpg-to-pdf",
    category: "document",
    isPrimary: true,
    accepts: ["image/jpeg", "image/png", ".jpg", ".jpeg", ".png"],
    outputs: ["application/pdf"],
    processing: createProcessing("local", false, false, {
      en: {
        retentionSummary: "Images are embedded into a PDF locally on your device.",
        privacyMessage: "This image-to-PDF workflow runs entirely in your browser."
      },
      es: {
        retentionSummary: "Las imágenes se incrustan localmente en un PDF en tu dispositivo.",
        privacyMessage: "Este flujo de imagen a PDF funciona completamente en tu navegador."
      },
      ja: {
        retentionSummary: "画像は端末内で PDF に埋め込まれます。",
        privacyMessage: "この画像から PDF への変換は完全にブラウザー内で動作します。"
      },
      zh: {
        retentionSummary: "图片会在你的设备上本地嵌入到 PDF 中。",
        privacyMessage: "这个图片转 PDF 的流程完全运行在浏览器里。"
      }
    }),
    aiActions: ["suggest-next-step"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 5,
    relatedToolSlugs: ["merge-pdf", "sign-pdf", "pdf-to-jpg"],
    copy: buildToolCopy({
      en: {
        title: "JPG to PDF",
        eyebrow: "Image bundle to document",
        description: "Combine JPG or PNG images into a single PDF locally with a calm, privacy-first workflow.",
        heroTitle: "Turn images into a PDF locally.",
        heroBody: "Drag in receipts, scans, or exports and download a single PDF without upload.",
        benefits: ["Supports JPG and PNG", "Local PDF creation", "Great for scans and receipts"],
        faqs: [
          { question: "Are the images uploaded?", answer: "No. Image embedding runs locally in your browser." },
          { question: "Can I sign the output next?", answer: "Yes. JPG to PDF pairs well with Sign PDF." }
        ]
      },
      es: {
        title: "JPG a PDF",
        eyebrow: "Imágenes a documento",
        description: "Combina imágenes JPG o PNG en un único PDF de forma local y privada.",
        heroTitle: "Convierte imágenes en un PDF localmente.",
        heroBody: "Arrastra recibos, escaneos o capturas y descarga un PDF sin subir nada.",
        benefits: ["Admite JPG y PNG", "Creación local de PDF", "Perfecto para escaneos y recibos"],
        faqs: [
          { question: "¿Se suben las imágenes?", answer: "No. La incrustación se hace localmente en tu navegador." },
          { question: "¿Puedo firmar el PDF después?", answer: "Sí. JPG a PDF encaja muy bien con Firmar PDF." }
        ]
      },
      ja: {
        title: "JPG to PDF",
        eyebrow: "画像を文書化",
        description: "JPG や PNG を 1 つの PDF にまとめ、ローカルで保存できます。",
        heroTitle: "画像をローカルで PDF 化。",
        heroBody: "レシートやスキャン画像をドラッグし、アップロードなしで 1 つの PDF にまとめます。",
        benefits: ["JPG と PNG に対応", "ローカルで PDF 作成", "スキャン整理に便利"],
        faqs: [
          { question: "画像はアップロードされますか？", answer: "いいえ。ブラウザー内で埋め込み処理されます。" },
          { question: "次に署名できますか？", answer: "はい。Sign PDF と相性が良いです。" }
        ]
      },
      zh: {
        title: "JPG 转 PDF",
        eyebrow: "图片生成文档",
        description: "将 JPG 或 PNG 图片在本地合成为一个 PDF，流程安静、私密、直接。",
        heroTitle: "本地把图片变成 PDF。",
        heroBody: "把票据、扫描件或导出的图片拖进来，无需上传就能下载单个 PDF。",
        benefits: ["支持 JPG 和 PNG", "本地生成 PDF", "适合扫描件和票据"],
        faqs: [
          { question: "图片会上传吗？", answer: "不会，图片嵌入过程全部发生在浏览器里。" },
          { question: "生成之后能继续签署吗？", answer: "可以，JPG 转 PDF 很适合接着用签署 PDF。" }
        ]
      }
    })
  }),
  createTool({
    id: "pdf-to-jpg",
    slug: "pdf-to-jpg",
    category: "document",
    isPrimary: false,
    accepts: ["application/pdf", ".pdf"],
    outputs: ["image/jpeg"],
    processing: createProcessing("hybrid", true, true, {
      en: {
        retentionSummary: "Rendering previews may use server assistance during launch.",
        privacyMessage: "This export path is AI-ready but currently uses hybrid rendering."
      },
      es: {
        retentionSummary: "Las previsualizaciones pueden usar asistencia del servidor en esta etapa inicial.",
        privacyMessage: "Esta exportación está lista para IA, pero ahora usa renderizado híbrido."
      },
      ja: {
        retentionSummary: "ローンチ時点ではプレビュー生成にサーバー補助を使う場合があります。",
        privacyMessage: "この書き出し経路は AI 連携を想定していますが、現時点ではハイブリッド描画です。"
      },
      zh: {
        retentionSummary: "首发阶段的预览渲染可能会使用服务端辅助。",
        privacyMessage: "这个导出流程已经为 AI 做好准备，但当前采用混合渲染。"
      }
    }),
    aiActions: ["suggest-next-step"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 2,
    relatedToolSlugs: ["ocr-pdf", "jpg-to-pdf", "compress-pdf"],
    copy: buildToolCopy({
      en: {
        title: "PDF to JPG",
        eyebrow: "Export pages as images",
        description: "Export PDF pages into JPG images with a hybrid rendering path and explicit disclosure.",
        heroTitle: "Turn PDF pages into JPG exports.",
        heroBody: "Use a clear hybrid workflow for previews, extraction, and follow-up AI actions.",
        benefits: ["Useful for previews and sharing", "Hybrid rendering with disclosure", "Pairs with OCR workflows"],
        faqs: [
          { question: "Why is this hybrid?", answer: "Launch rendering uses a hybrid path while the browser-first stack expands." },
          { question: "Can I use OCR after this?", answer: "Yes. OCR remains the best path for text extraction." }
        ]
      },
      es: {
        title: "PDF a JPG",
        eyebrow: "Exporta páginas como imágenes",
        description: "Exporta páginas PDF a JPG con una ruta híbrida y aviso explícito.",
        heroTitle: "Convierte páginas PDF a JPG.",
        heroBody: "Usa un flujo híbrido claro para previsualización, extracción y acciones posteriores.",
        benefits: ["Útil para vistas previas", "Render híbrido con aviso", "Encaja con OCR"],
        faqs: [
          { question: "¿Por qué es híbrido?", answer: "El lanzamiento usa una ruta híbrida mientras ampliamos la pila browser-first." },
          { question: "¿Puedo usar OCR después?", answer: "Sí. OCR sigue siendo la mejor ruta para extraer texto." }
        ]
      },
      ja: {
        title: "PDF to JPG",
        eyebrow: "ページを画像化",
        description: "PDF ページを JPG として書き出すハイブリッド経路を提供します。",
        heroTitle: "PDF ページを JPG に変換。",
        heroBody: "プレビューや抽出向けに、処理方法を明示したハイブリッドフローを使います。",
        benefits: ["プレビューに便利", "ハイブリッド処理を明示", "OCR と相性が良い"],
        faqs: [
          { question: "なぜハイブリッドですか？", answer: "ローンチ時点では browser-first を拡張中のため、ハイブリッド経路です。" },
          { question: "OCR に進めますか？", answer: "はい。文字抽出には OCR が最適です。" }
        ]
      },
      zh: {
        title: "PDF 转 JPG",
        eyebrow: "按页导出图片",
        description: "通过混合渲染路径把 PDF 页面导出成 JPG，并明确披露处理方式。",
        heroTitle: "把 PDF 页面导出成 JPG。",
        heroBody: "适合预览、抽取和继续进入后续 AI 动作的清晰混合流程。",
        benefits: ["适合预览和分享", "混合渲染且有披露", "可衔接 OCR 工作流"],
        faqs: [
          { question: "为什么是混合模式？", answer: "首版渲染暂时采用混合路径，browser-first 能力还在继续补齐。" },
          { question: "之后还能做 OCR 吗？", answer: "可以，提取文字仍建议直接走 OCR。" }
        ]
      }
    })
  }),
  createTool({
    id: "mp4-to-mp3",
    slug: "mp4-to-mp3",
    category: "media",
    isPrimary: false,
    accepts: ["video/mp4", ".mp4"],
    outputs: ["audio/mpeg"],
    processing: createProcessing("server", true, true, {
      en: {
        retentionSummary: "Media extraction is handled in a separate server pipeline.",
        privacyMessage: "This secondary tool is available through a server-assisted media path."
      },
      es: {
        retentionSummary: "La extracción multimedia se procesa en una canalización de servidor independiente.",
        privacyMessage: "Esta herramienta secundaria se ofrece mediante una ruta multimedia asistida por servidor."
      },
      ja: {
        retentionSummary: "メディア抽出は独立したサーバーパイプラインで処理されます。",
        privacyMessage: "この補助ツールはサーバー補助のメディア経路で提供されます。"
      },
      zh: {
        retentionSummary: "媒体提取会通过独立的服务端管线处理。",
        privacyMessage: "这个次级工具通过服务端辅助的媒体处理路径提供。"
      }
    }),
    aiActions: ["suggest-next-step"],
    requiresPlan: "free",
    maxAnonymousExecutionsPerDay: 1,
    relatedToolSlugs: ["word-to-pdf", "pdf-to-word", "ocr-pdf"],
    copy: buildToolCopy({
      en: {
        title: "MP4 to MP3",
        eyebrow: "Secondary media tool",
        description: "A lightweight server-assisted media converter that stays secondary to the document-first hub.",
        heroTitle: "Extract MP3 audio from MP4 video.",
        heroBody: "This launch keeps media tools available without distracting from the document core.",
        benefits: ["Useful secondary utility", "Clear server disclosure", "Discoverable from More Tools"],
        faqs: [
          { question: "Is this a core document tool?", answer: "No. MP4 to MP3 is intentionally a secondary utility in V1." },
          { question: "Why is it server-assisted?", answer: "Media extraction uses a dedicated server pipeline at launch." }
        ]
      },
      es: {
        title: "MP4 a MP3",
        eyebrow: "Herramienta secundaria",
        description: "Un convertidor multimedia asistido por servidor que se mantiene secundario frente al núcleo documental.",
        heroTitle: "Extrae audio MP3 desde video MP4.",
        heroBody: "El lanzamiento mantiene utilidades multimedia sin distraer del foco documental.",
        benefits: ["Utilidad secundaria útil", "Aviso claro de servidor", "Visible en More Tools"],
        faqs: [
          { question: "¿Es una herramienta principal?", answer: "No. MP4 a MP3 es una utilidad secundaria en la V1." },
          { question: "¿Por qué usa servidor?", answer: "La extracción multimedia usa una canalización dedicada en servidor." }
        ]
      },
      ja: {
        title: "MP4 to MP3",
        eyebrow: "補助メディアツール",
        description: "文書中心のハブを崩さずに提供するサーバー補助型のメディア変換です。",
        heroTitle: "MP4 から MP3 を抽出。",
        heroBody: "メディア機能は使えるようにしつつ、文書中心の体験を崩しません。",
        benefits: ["補助ユーティリティとして提供", "サーバー処理を明示", "More Tools からアクセス"],
        faqs: [
          { question: "これは主要ツールですか？", answer: "いいえ。V1 では補助的なメディアツールです。" },
          { question: "なぜサーバー処理ですか？", answer: "メディア抽出は専用サーバーパイプラインを使います。" }
        ]
      },
      zh: {
        title: "MP4 转 MP3",
        eyebrow: "次级媒体工具",
        description: "作为文档主站的补充，提供一个服务端辅助的轻量媒体转换工具。",
        heroTitle: "从 MP4 提取 MP3 音频。",
        heroBody: "媒体工具会保留可用，但不会抢走文档主产品的叙事中心。",
        benefits: ["作为补充工具提供", "服务端处理披露清晰", "通过 More Tools 可发现"],
        faqs: [
          { question: "这是核心工具吗？", answer: "不是，MP4 转 MP3 在 V1 里刻意保持为次级工具。" },
          { question: "为什么要服务端处理？", answer: "媒体提取在首版使用独立的服务端管线。" }
        ]
      }
    })
  })
];

export function getToolBySlug(slug: string): ToolDefinition {
  const tool = TOOL_DEFINITIONS.find((entry) => entry.slug === slug);

  if (!tool) {
    throw new Error(`Unknown tool slug: ${slug}`);
  }

  return tool;
}

export function getPrimaryTools(): ToolDefinition[] {
  return TOOL_DEFINITIONS.filter((tool) => tool.isPrimary);
}

export function getSecondaryTools(): ToolDefinition[] {
  return TOOL_DEFINITIONS.filter((tool) => !tool.isPrimary);
}
