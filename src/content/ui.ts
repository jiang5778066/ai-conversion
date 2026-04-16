import type { LocaleCode } from "@/features/i18n/types";

type UiCopy = {
  brandTagline: string;
  planLabels: {
    free: string;
    pro: string;
  };
  toolRunner: {
    modeLabels: {
      local: string;
      hybrid: string;
      server: string;
    };
    runWorkflow: string;
    selectFiles: string;
    pageSelectionLabel: string;
    pageSelectionPlaceholder: string;
    pageSelectionHint: string;
    ocrLanguageLabel: string;
    ocrLanguageEnglish: string;
    ocrLanguageChinese: string;
    ocrLanguageMixed: string;
    ocrProgressLabel: string;
    signatureDrawLabel: string;
    signatureDrawHint: string;
    signatureNameLabel: string;
    signaturePlaceholder: string;
    signatureDefaultName: string;
    saveSignature: string;
    useSavedSignature: string;
    deleteSignature: string;
    savedSignaturesTitle: string;
    noSavedSignatures: string;
    noSignatureToSave: string;
    clearSignature: string;
    signaturePlacementTitle: string;
    signaturePlacementHint: string;
    signaturePlacementEmpty: string;
    signaturePageNumberLabel: string;
    signaturePageTotalLabel: string;
    signatureSizeLabel: string;
    signatureEditorSignatureTool: string;
    signatureEditorTextTool: string;
    signatureEditorDateTool: string;
    signatureEditorManageSignatures: string;
    signatureEditorLoadingPreview: string;
    signatureEditorPreviewFailed: string;
    signatureEditorUploadHint: string;
    signatureEditorInspectorTitle: string;
    signatureEditorElementCount: string;
    signatureEditorInspectorEmpty: string;
    signatureEditorActiveSignatureLabel: string;
    signatureEditorNoActiveSignature: string;
    signatureEditorPageLabel: string;
    signatureEditorSignatureDialogTitle: string;
    signatureEditorCloseDialog: string;
    signatureEditorTextValueLabel: string;
    signatureEditorTextEditInlineHint: string;
    signatureEditorDateValueLabel: string;
    signatureEditorDateFormatLabel: string;
    signatureEditorFontLabel: string;
    signatureEditorFontSans: string;
    signatureEditorFontSerif: string;
    signatureEditorFontMono: string;
    signatureEditorFontSizeLabel: string;
    signatureEditorColorLabel: string;
    signatureEditorResizeLabel: string;
    signatureEditorSwapSignature: string;
    acknowledgeSuffix: string;
    runTool: string;
    running: string;
    results: string;
    downloadPrefix: string;
    aiNextSteps: string;
    warningsTitle: string;
    warningsExpand: string;
    warningsCollapse: string;
    emptyResult: string;
    noFiles: string;
    needsAcknowledgement: string;
    needsPro: string;
    anonymousLimit: string;
    toolFailed: string;
    aiNeedsPro: string;
    aiFailed: string;
    aiActionLabels: Record<string, string>;
  };
  theme: {
    switchToDark: string;
    switchToLight: string;
  };
  toolCard: {
    secondaryUtility: string;
    documentWorkflow: string;
  };
  history: {
    empty: string;
    title: string;
    body: string;
    openBilling: string;
    openHistory: string;
    recentHistory: string;
    localStorageNote: string;
    currentPlan: string;
    planManagement: string;
    switchToFree: string;
    switchToPro: string;
    demoWorkspace: string;
    maxFileSize: string;
    historyRetention: string;
    ocrEnabled: string;
    ocrUpgrade: string;
    billingBody: string;
  };
  billing: {
    eyebrow: string;
    title: string;
    body: string;
    availableNowTitle: string;
    demoTitle: string;
    demoBody: string;
    futureTitle: string;
    futureBody: string;
    freeSummary: string;
    proSummary: string;
    currentPlanCta: string;
    upgradeCta: string;
    manageSubscriptionCta: string;
    recommendedBadge: string;
    currentBadge: string;
    includedLabel: string;
    notIncludedLabel: string;
    aiCreditsLabel: string;
    batchLabel: string;
    daysSuffix: string;
    valueSeparator: string;
    checkoutUnavailable: string;
    checkoutSyncing: string;
    portalUnavailable: string;
    syncingNotice: string;
  };
  legal: {
    privacyExtra: string;
    helpItems: string[];
    termsExtra: string;
  };
};

export const uiCopy: Record<LocaleCode, UiCopy> = {
  en: {
    brandTagline: "Private document workflows",
    planLabels: { free: "Free", pro: "Pro" },
    toolRunner: {
      modeLabels: { local: "Local", hybrid: "Hybrid", server: "Server" },
      runWorkflow: "Run this workflow",
      selectFiles: "Select files",
      pageSelectionLabel: "Pages to extract",
      pageSelectionPlaceholder: "1,3-5",
      pageSelectionHint: "Leave empty for all pages. Example:",
      ocrLanguageLabel: "OCR language",
      ocrLanguageEnglish: "English",
      ocrLanguageChinese: "Simplified Chinese",
      ocrLanguageMixed: "English + Simplified Chinese",
      ocrProgressLabel: "OCR progress",
      signatureDrawLabel: "Draw your signature",
      signatureDrawHint: "Draw with your mouse, trackpad, or pen. Drawing again makes the new signature active.",
      signatureNameLabel: "Signature name",
      signaturePlaceholder: "Alex Morgan",
      signatureDefaultName: "Signature",
      saveSignature: "Save signature",
      useSavedSignature: "Use this signature",
      deleteSignature: "Delete",
      savedSignaturesTitle: "Saved signatures",
      noSavedSignatures: "No saved signatures yet. Draw one above and save it for reuse.",
      noSignatureToSave: "Draw a signature before saving it to your library.",
      clearSignature: "Clear drawing",
      signaturePlacementTitle: "Place signature",
      signaturePlacementHint: "Click anywhere on the page to place the signature, then drag it to fine-tune the position.",
      signaturePlacementEmpty: "Draw or select a signature to preview its placement.",
      signaturePageNumberLabel: "Target page",
      signaturePageTotalLabel: "PDF pages:",
      signatureSizeLabel: "Signature size",
      signatureEditorSignatureTool: "Signature",
      signatureEditorTextTool: "Text",
      signatureEditorDateTool: "Date",
      signatureEditorManageSignatures: "Manage signatures",
      signatureEditorLoadingPreview: "Loading PDF preview...",
      signatureEditorPreviewFailed: "The PDF preview could not be loaded. Try uploading the file again.",
      signatureEditorUploadHint: "Upload a PDF to preview pages, place annotations, and export a signed copy.",
      signatureEditorInspectorTitle: "Inspector",
      signatureEditorElementCount: "elements",
      signatureEditorInspectorEmpty: "Tap a tool to add a new element, or select one on the PDF to edit its details.",
      signatureEditorActiveSignatureLabel: "Active signature:",
      signatureEditorNoActiveSignature: "No active signature yet. Choose Signature to create or select one.",
      signatureEditorPageLabel: "Page",
      signatureEditorSignatureDialogTitle: "Create or choose a signature",
      signatureEditorCloseDialog: "Close",
      signatureEditorTextValueLabel: "Text content",
      signatureEditorTextEditInlineHint: "You're editing this text directly on the PDF. Use the inspector for style changes.",
      signatureEditorDateValueLabel: "Date value",
      signatureEditorDateFormatLabel: "Date format",
      signatureEditorFontLabel: "Font",
      signatureEditorFontSans: "Sans",
      signatureEditorFontSerif: "Serif",
      signatureEditorFontMono: "Mono",
      signatureEditorFontSizeLabel: "Font size",
      signatureEditorColorLabel: "Color",
      signatureEditorResizeLabel: "Resize annotation",
      signatureEditorSwapSignature: "Choose different signature",
      acknowledgeSuffix: "This workflow requires explicit acknowledgement before it can run.",
      runTool: "Run tool",
      running: "Running...",
      results: "Results",
      downloadPrefix: "Download",
      aiNextSteps: "AI-enhanced next steps",
      warningsTitle: "Warnings",
      warningsExpand: "Show all",
      warningsCollapse: "Collapse",
      emptyResult: "Run the workflow to get a downloadable result and AI-enhanced follow-up suggestions.",
      noFiles: "Add at least one file to continue.",
      needsAcknowledgement: "Please acknowledge the processing disclosure first.",
      needsPro: "This workflow needs Pro. Visit billing to upgrade your plan.",
      anonymousLimit: "You have reached the anonymous daily limit for this workflow. Sign in or upgrade to continue.",
      toolFailed: "The workflow could not complete.",
      aiNeedsPro: "This AI action needs Pro in the current launch build.",
      aiFailed: "The AI action could not complete.",
      aiActionLabels: {
        "summarize-document": "Summarize document",
        "translate-document": "Translate document",
        "clean-up-ocr": "Clean up OCR",
        "suggest-next-step": "Suggest next step"
      }
    },
    theme: {
      switchToDark: "Switch to dark theme",
      switchToLight: "Switch to light theme"
    },
    toolCard: {
      secondaryUtility: "Secondary utility",
      documentWorkflow: "Document workflow"
    },
    history: {
      empty: "No workflow history yet. Run a tool and your recent server-backed activity will appear here.",
      title: "History",
      body: "Your recent workflow activity is stored in your account workspace once you sign in.",
      openBilling: "Open billing",
      openHistory: "Open full history",
      recentHistory: "Recent workflow history",
      localStorageNote: "Signed-in workflow history is read from your Supabase-backed workspace.",
      currentPlan: "Current plan",
      planManagement: "Plan management",
      switchToFree: "Switch to Free",
      switchToPro: "Switch to Pro",
      demoWorkspace: "Workspace",
      maxFileSize: "Max file size",
      historyRetention: "History retention",
      ocrEnabled: "OCR",
      ocrUpgrade: "Upgrade to Pro",
      billingBody: "Manage your current plan, launch Paddle checkout, and review synced entitlements."
    },
    billing: {
      eyebrow: "Subscription status",
      title: "Choose the plan that matches your document workload.",
      body: "Free covers browser-first essentials. Pro unlocks OCR, AI-enhanced follow-up actions, larger limits, and longer history.",
      availableNowTitle: "What changes right now",
      demoTitle: "Live billing flow",
      demoBody: "Upgrades open Paddle Checkout and access is granted after the webhook sync completes.",
      futureTitle: "Included now",
      futureBody: "Checkout, billing portal, subscription sync, and self-serve payment management through Paddle.",
      freeSummary: "Browser-first essentials",
      proSummary: "AI-enhanced power workflows",
      currentPlanCta: "Current plan",
      upgradeCta: "Upgrade to Pro",
      manageSubscriptionCta: "Manage subscription",
      recommendedBadge: "Recommended",
      currentBadge: "Active now",
      includedLabel: "Included",
      notIncludedLabel: "Not included",
      aiCreditsLabel: "AI credits",
      batchLabel: "Batch workflows",
      daysSuffix: " days",
      valueSeparator: ": ",
      checkoutUnavailable: "Paddle Checkout is unavailable right now. Please verify billing environment variables and try again.",
      checkoutSyncing: "Checkout completed. We're syncing your subscription status now.",
      portalUnavailable: "The billing portal is not ready for this account yet.",
      syncingNotice: "Billing sync updates usually appear within a few seconds after Paddle confirms payment."
    },
    legal: {
      privacyExtra: "Supported browser-first tools keep file contents on-device. Hybrid and server-assisted workflows always require explicit disclosure before use.",
      helpItems: [
        "Local tools run in-browser and avoid uploads for supported file types.",
        "Hybrid and server-assisted tools require explicit acknowledgement before use.",
        "Pro unlocks OCR and AI-enhanced follow-up actions in this launch build."
      ],
      termsExtra: "Launch features are provided as-is for evaluation. Always review document outputs before sharing, signing, or filing them."
    }
  },
  es: {
    brandTagline: "Flujos documentales privados",
    planLabels: { free: "Gratis", pro: "Pro" },
    toolRunner: {
      modeLabels: { local: "Local", hybrid: "Híbrido", server: "Servidor" },
      runWorkflow: "Ejecutar este flujo",
      selectFiles: "Seleccionar archivos",
      pageSelectionLabel: "Páginas para extraer",
      pageSelectionPlaceholder: "1,3-5",
      pageSelectionHint: "Déjalo vacío para todas las páginas. Ejemplo:",
      ocrLanguageLabel: "Idioma OCR",
      ocrLanguageEnglish: "Inglés",
      ocrLanguageChinese: "Chino simplificado",
      ocrLanguageMixed: "Inglés + chino simplificado",
      ocrProgressLabel: "Progreso OCR",
      signatureDrawLabel: "Dibuja tu firma",
      signatureDrawHint: "Dibuja con ratón, trackpad o lápiz. Si vuelves a dibujar, esa firma pasa a ser la activa.",
      signatureNameLabel: "Nombre de la firma",
      signaturePlaceholder: "Alex Morgan",
      signatureDefaultName: "Firma",
      saveSignature: "Guardar firma",
      useSavedSignature: "Usar esta firma",
      deleteSignature: "Eliminar",
      savedSignaturesTitle: "Firmas guardadas",
      noSavedSignatures: "Todavía no hay firmas guardadas. Dibuja una arriba y guárdala para reutilizarla.",
      noSignatureToSave: "Dibuja una firma antes de guardarla en tu biblioteca.",
      clearSignature: "Borrar dibujo",
      signaturePlacementTitle: "Colocar firma",
      signaturePlacementHint: "Haz clic en cualquier parte de la página para colocar la firma y arrástrala para ajustar la posición.",
      signaturePlacementEmpty: "Dibuja o selecciona una firma para previsualizar su posición.",
      signaturePageNumberLabel: "Página destino",
      signaturePageTotalLabel: "Páginas del PDF:",
      signatureSizeLabel: "Tamaño de la firma",
      signatureEditorSignatureTool: "Firma",
      signatureEditorTextTool: "Texto",
      signatureEditorDateTool: "Fecha",
      signatureEditorManageSignatures: "Gestionar firmas",
      signatureEditorLoadingPreview: "Cargando vista previa del PDF...",
      signatureEditorPreviewFailed: "No se pudo cargar la vista previa del PDF. Vuelve a subir el archivo.",
      signatureEditorUploadHint: "Sube un PDF para previsualizar páginas, colocar elementos y exportar la copia firmada.",
      signatureEditorInspectorTitle: "Inspector",
      signatureEditorElementCount: "elementos",
      signatureEditorInspectorEmpty: "Pulsa una herramienta para agregar un elemento nuevo, o selecciona uno en el PDF para editar sus detalles.",
      signatureEditorActiveSignatureLabel: "Firma activa:",
      signatureEditorNoActiveSignature: "Aún no hay firma activa. Elige Firma para crear o seleccionar una.",
      signatureEditorPageLabel: "Página",
      signatureEditorSignatureDialogTitle: "Crear o elegir una firma",
      signatureEditorCloseDialog: "Cerrar",
      signatureEditorTextValueLabel: "Contenido del texto",
      signatureEditorTextEditInlineHint: "Este texto se está editando directamente sobre el PDF. Usa el inspector para cambiar el estilo.",
      signatureEditorDateValueLabel: "Valor de fecha",
      signatureEditorDateFormatLabel: "Formato de fecha",
      signatureEditorFontLabel: "Fuente",
      signatureEditorFontSans: "Sans",
      signatureEditorFontSerif: "Serif",
      signatureEditorFontMono: "Mono",
      signatureEditorFontSizeLabel: "Tamaño de fuente",
      signatureEditorColorLabel: "Color",
      signatureEditorResizeLabel: "Redimensionar elemento",
      signatureEditorSwapSignature: "Elegir otra firma",
      acknowledgeSuffix: "Este flujo requiere confirmación explícita antes de ejecutarse.",
      runTool: "Ejecutar herramienta",
      running: "Procesando...",
      results: "Resultados",
      downloadPrefix: "Descargar",
      aiNextSteps: "Siguientes pasos con IA",
      warningsTitle: "Avisos",
      warningsExpand: "Ver todo",
      warningsCollapse: "Ocultar",
      emptyResult: "Ejecuta el flujo para obtener un resultado descargable y sugerencias mejoradas con IA.",
      noFiles: "Añade al menos un archivo para continuar.",
      needsAcknowledgement: "Confirma primero el aviso de procesamiento.",
      needsPro: "Este flujo requiere Pro. Ve a facturación para mejorar tu plan.",
      anonymousLimit: "Has alcanzado el límite diario anónimo para este flujo. Entra o mejora tu plan para continuar.",
      toolFailed: "No se pudo completar el flujo.",
      aiNeedsPro: "Esta acción con IA requiere Pro en esta versión.",
      aiFailed: "La acción con IA no pudo completarse.",
      aiActionLabels: {
        "summarize-document": "Resumir documento",
        "translate-document": "Traducir documento",
        "clean-up-ocr": "Limpiar OCR",
        "suggest-next-step": "Sugerir siguiente paso"
      }
    },
    theme: {
      switchToDark: "Cambiar a tema oscuro",
      switchToLight: "Cambiar a tema claro"
    },
    toolCard: {
      secondaryUtility: "Utilidad secundaria",
      documentWorkflow: "Flujo documental"
    },
    history: {
      empty: "Todavía no hay historial. Ejecuta una herramienta y tu actividad reciente aparecerá aquí.",
      title: "Historial",
      body: "Se guarda localmente en esta versión inicial hasta conectar el índice de historial del backend.",
      openBilling: "Abrir facturación",
      openHistory: "Abrir historial completo",
      recentHistory: "Historial reciente",
      localStorageNote: "El historial con sesión iniciada se lee desde tu espacio de trabajo conectado a Supabase.",
      currentPlan: "Plan actual",
      planManagement: "Gestión del plan",
      switchToFree: "Cambiar a Gratis",
      switchToPro: "Cambiar a Pro",
      demoWorkspace: "Espacio de trabajo",
      maxFileSize: "Tamaño máximo",
      historyRetention: "Retención del historial",
      ocrEnabled: "OCR",
      ocrUpgrade: "Mejorar a Pro",
      billingBody: "Gestiona tu plan actual, abre el checkout de Paddle y revisa los permisos sincronizados."
    },
    billing: {
      eyebrow: "Estado de la suscripción",
      title: "Elige el plan que encaje con tu carga documental.",
      body: "Gratis cubre lo esencial en el navegador. Pro desbloquea OCR, acciones posteriores con IA, límites más altos e historial más largo.",
      availableNowTitle: "Qué cambia ahora mismo",
      demoTitle: "Flujo de facturación en vivo",
      demoBody: "Las mejoras abren Paddle Checkout y el acceso se activa cuando termina la sincronización del webhook.",
      futureTitle: "Disponible ahora",
      futureBody: "Checkout, portal de facturación, sincronización de suscripciones y gestión autónoma con Paddle.",
      freeSummary: "Esenciales browser-first",
      proSummary: "Flujos potentes mejorados con IA",
      currentPlanCta: "Plan actual",
      upgradeCta: "Mejorar a Pro",
      manageSubscriptionCta: "Gestionar suscripción",
      recommendedBadge: "Recomendado",
      currentBadge: "Activo ahora",
      includedLabel: "Incluido",
      notIncludedLabel: "No incluido",
      aiCreditsLabel: "Créditos de IA",
      batchLabel: "Flujos por lotes",
      daysSuffix: " días",
      valueSeparator: ": ",
      checkoutUnavailable: "Paddle Checkout no está disponible ahora mismo. Verifica las variables de entorno de facturación e inténtalo otra vez.",
      checkoutSyncing: "La compra se completó. Estamos sincronizando el estado de tu suscripción.",
      portalUnavailable: "El portal de facturación todavía no está listo para esta cuenta.",
      syncingNotice: "La actualización de facturación suele aparecer pocos segundos después de la confirmación de Paddle."
    },
    legal: {
      privacyExtra: "Las herramientas browser-first mantienen el contenido en el dispositivo. Los flujos híbridos o asistidos por servidor siempre muestran un aviso explícito.",
      helpItems: [
        "Las herramientas locales corren en el navegador y evitan subidas para tipos compatibles.",
        "Las herramientas híbridas o asistidas por servidor requieren confirmación explícita.",
        "Pro desbloquea OCR y acciones posteriores con IA en esta versión."
      ],
      termsExtra: "Las funciones de lanzamiento se ofrecen para evaluación. Revisa siempre los documentos antes de compartirlos, firmarlos o archivarlos."
    }
  },
  ja: {
    brandTagline: "プライベートな文書ワークフロー",
    planLabels: { free: "Free", pro: "Pro" },
    toolRunner: {
      modeLabels: { local: "ローカル", hybrid: "ハイブリッド", server: "サーバー" },
      runWorkflow: "このワークフローを実行",
      selectFiles: "ファイルを選択",
      pageSelectionLabel: "抽出するページ",
      pageSelectionPlaceholder: "1,3-5",
      pageSelectionHint: "空欄なら全ページです。例:",
      ocrLanguageLabel: "OCR 言語",
      ocrLanguageEnglish: "英語",
      ocrLanguageChinese: "簡体字中国語",
      ocrLanguageMixed: "英語 + 簡体字中国語",
      ocrProgressLabel: "OCR 進行状況",
      signatureDrawLabel: "署名を手書き",
      signatureDrawHint: "マウス、トラックパッド、ペンで署名できます。描き直すと新しい署名が現在の署名になります。",
      signatureNameLabel: "署名名",
      signaturePlaceholder: "Alex Morgan",
      signatureDefaultName: "署名",
      saveSignature: "署名を保存",
      useSavedSignature: "この署名を使う",
      deleteSignature: "削除",
      savedSignaturesTitle: "保存済み署名",
      noSavedSignatures: "まだ保存済みの署名はありません。上で描いて保存すると再利用できます。",
      noSignatureToSave: "保存する前に署名を描いてください。",
      clearSignature: "描画をクリア",
      signaturePlacementTitle: "署名の配置",
      signaturePlacementHint: "ページ上の任意の位置をクリックして配置し、ドラッグして微調整できます。",
      signaturePlacementEmpty: "配置を確認するには署名を描くか選択してください。",
      signaturePageNumberLabel: "対象ページ",
      signaturePageTotalLabel: "PDF ページ数:",
      signatureSizeLabel: "署名サイズ",
      signatureEditorSignatureTool: "署名",
      signatureEditorTextTool: "テキスト",
      signatureEditorDateTool: "日付",
      signatureEditorManageSignatures: "署名を管理",
      signatureEditorLoadingPreview: "PDF プレビューを読み込み中...",
      signatureEditorPreviewFailed: "PDF プレビューを読み込めませんでした。ファイルをもう一度アップロードしてください。",
      signatureEditorUploadHint: "PDF をアップロードすると、ページを確認しながら配置して署名済みコピーを書き出せます。",
      signatureEditorInspectorTitle: "インスペクタ",
      signatureEditorElementCount: "要素",
      signatureEditorInspectorEmpty: "ツールを押して新しい要素を追加するか、PDF 上の要素を選択して詳細を編集してください。",
      signatureEditorActiveSignatureLabel: "現在の署名:",
      signatureEditorNoActiveSignature: "まだ有効な署名がありません。署名ツールから作成または選択してください。",
      signatureEditorPageLabel: "ページ",
      signatureEditorSignatureDialogTitle: "署名を作成または選択",
      signatureEditorCloseDialog: "閉じる",
      signatureEditorTextValueLabel: "テキスト内容",
      signatureEditorTextEditInlineHint: "このテキストは PDF 上で直接編集しています。スタイル変更はインスペクタを使ってください。",
      signatureEditorDateValueLabel: "日付の値",
      signatureEditorDateFormatLabel: "日付形式",
      signatureEditorFontLabel: "フォント",
      signatureEditorFontSans: "Sans",
      signatureEditorFontSerif: "Serif",
      signatureEditorFontMono: "Mono",
      signatureEditorFontSizeLabel: "文字サイズ",
      signatureEditorColorLabel: "色",
      signatureEditorResizeLabel: "要素をリサイズ",
      signatureEditorSwapSignature: "別の署名を選ぶ",
      acknowledgeSuffix: "このワークフローは実行前に明示的な確認が必要です。",
      runTool: "ツールを実行",
      running: "実行中...",
      results: "結果",
      downloadPrefix: "ダウンロード",
      aiNextSteps: "AI 強化の次ステップ",
      warningsTitle: "注意事項",
      warningsExpand: "すべて表示",
      warningsCollapse: "折りたたむ",
      emptyResult: "ワークフローを実行すると、ダウンロード可能な結果と AI 強化の提案が表示されます。",
      noFiles: "続行するには少なくとも 1 つのファイルを追加してください。",
      needsAcknowledgement: "まず処理内容への確認を行ってください。",
      needsPro: "このワークフローには Pro が必要です。課金ページでアップグレードしてください。",
      anonymousLimit: "このワークフローの匿名利用上限に達しました。サインインするかアップグレードしてください。",
      toolFailed: "ワークフローを完了できませんでした。",
      aiNeedsPro: "この AI アクションは現行ビルドでは Pro が必要です。",
      aiFailed: "AI アクションを完了できませんでした。",
      aiActionLabels: {
        "summarize-document": "文書を要約",
        "translate-document": "文書を翻訳",
        "clean-up-ocr": "OCR を整える",
        "suggest-next-step": "次のステップを提案"
      }
    },
    theme: {
      switchToDark: "ダークテーマに切り替え",
      switchToLight: "ライトテーマに切り替え"
    },
    toolCard: {
      secondaryUtility: "補助ユーティリティ",
      documentWorkflow: "文書ワークフロー"
    },
    history: {
      empty: "履歴はまだありません。ツールを実行すると最近のアクティビティがここに表示されます。",
      title: "履歴",
      body: "バックエンド履歴インデックスを接続するまでは、この初期版ではローカル保存です。",
      openBilling: "請求を開く",
      openHistory: "履歴を開く",
      recentHistory: "最近のワークフロー履歴",
      localStorageNote: "サインイン済みの履歴は Supabase に接続されたワークスペースから読み込みます。",
      currentPlan: "現在のプラン",
      planManagement: "プラン管理",
      switchToFree: "Free に切り替え",
      switchToPro: "Pro に切り替え",
      demoWorkspace: "ワークスペース",
      maxFileSize: "最大ファイルサイズ",
      historyRetention: "履歴保持期間",
      ocrEnabled: "OCR",
      ocrUpgrade: "Pro にアップグレード",
      billingBody: "現在のプラン、Paddle Checkout、同期済みの権限状態を管理します。"
    },
    billing: {
      eyebrow: "サブスクリプション状況",
      title: "文書ワークロードに合うプランを選べます。",
      body: "Free は browser-first の基本機能向け。Pro では OCR、AI 強化の次アクション、より大きな制限、長い履歴が使えます。",
      availableNowTitle: "今すぐ変わる内容",
      demoTitle: "本番課金フロー",
      demoBody: "アップグレードでは Paddle Checkout を開き、Webhook の同期完了後に購読アクセスを反映します。",
      futureTitle: "現在含まれる内容",
      futureBody: "Paddle による Checkout、課金ポータル、購読同期、セルフサービス管理。",
      freeSummary: "browser-first の基本機能",
      proSummary: "AI 強化の高機能ワークフロー",
      currentPlanCta: "現在のプラン",
      upgradeCta: "Pro にアップグレード",
      manageSubscriptionCta: "購読を管理",
      recommendedBadge: "おすすめ",
      currentBadge: "利用中",
      includedLabel: "含まれる",
      notIncludedLabel: "未対応",
      aiCreditsLabel: "AI クレジット",
      batchLabel: "バッチワークフロー",
      daysSuffix: " 日",
      valueSeparator: "：",
      checkoutUnavailable: "Paddle Checkout を開始できませんでした。課金用の環境変数を確認してから、もう一度お試しください。",
      checkoutSyncing: "購入は完了しました。現在、購読状態を同期しています。",
      portalUnavailable: "このアカウントではまだ課金ポータルを開けません。",
      syncingNotice: "Paddle の支払い確定から数秒で課金状態が反映されることがほとんどです。"
    },
    legal: {
      privacyExtra: "browser-first 対応ツールは内容を端末上に保持します。ハイブリッドやサーバー補助フローは必ず明示的に表示します。",
      helpItems: [
        "ローカルツールはブラウザー内で動作し、対応ファイルではアップロードを避けます。",
        "ハイブリッドまたはサーバー補助ツールは明示的な確認が必要です。",
        "Pro で OCR と AI 強化アクションが使えます。"
      ],
      termsExtra: "ローンチ機能は評価用として提供されます。共有・署名・保存の前に必ず出力を確認してください。"
    }
  },
  zh: {
    brandTagline: "私密文档工作流",
    planLabels: { free: "免费版", pro: "专业版" },
    toolRunner: {
      modeLabels: { local: "本地", hybrid: "混合", server: "服务端" },
      runWorkflow: "运行这个工作流",
      selectFiles: "选择文件",
      pageSelectionLabel: "提取页码",
      pageSelectionPlaceholder: "1,3-5",
      pageSelectionHint: "留空表示全部页面，例如：",
      ocrLanguageLabel: "OCR 语言",
      ocrLanguageEnglish: "英文",
      ocrLanguageChinese: "简体中文",
      ocrLanguageMixed: "英文 + 简体中文",
      ocrProgressLabel: "OCR 进度",
      signatureDrawLabel: "手写签名",
      signatureDrawHint: "可以用鼠标、触控板或手写笔绘制。重新绘制后，新签名会自动成为当前签名。",
      signatureNameLabel: "签名名称",
      signaturePlaceholder: "Alex Morgan",
      signatureDefaultName: "签名",
      saveSignature: "保存签名",
      useSavedSignature: "使用这个签名",
      deleteSignature: "删除",
      savedSignaturesTitle: "已保存签名",
      noSavedSignatures: "还没有保存的签名。先在上方手写，再保存到签名库里。",
      noSignatureToSave: "请先手写一个签名，再保存到签名库。",
      clearSignature: "清空绘制",
      signaturePlacementTitle: "放置签名",
      signaturePlacementHint: "点击页面任意位置即可放置签名，也可以继续拖动微调位置。",
      signaturePlacementEmpty: "先手写或选择一个签名，才能预览放置效果。",
      signaturePageNumberLabel: "目标页码",
      signaturePageTotalLabel: "PDF 页数：",
      signatureSizeLabel: "签名大小",
      signatureEditorSignatureTool: "Signature",
      signatureEditorTextTool: "Text",
      signatureEditorDateTool: "Date",
      signatureEditorManageSignatures: "管理签名",
      signatureEditorLoadingPreview: "正在加载 PDF 预览...",
      signatureEditorPreviewFailed: "PDF 预览加载失败，请重新上传文件。",
      signatureEditorUploadHint: "上传 PDF 后即可预览页面、放置元素并导出签署结果。",
      signatureEditorInspectorTitle: "属性面板",
      signatureEditorElementCount: "个元素",
      signatureEditorInspectorEmpty: "点击上方工具可直接添加新元素，选中 PDF 上的元素后可继续编辑属性。",
      signatureEditorActiveSignatureLabel: "当前签名：",
      signatureEditorNoActiveSignature: "还没有当前签名，点击 Signature 先创建或选择一个。",
      signatureEditorPageLabel: "第",
      signatureEditorSignatureDialogTitle: "创建或选择一个签名",
      signatureEditorCloseDialog: "关闭",
      signatureEditorTextValueLabel: "文字内容",
      signatureEditorTextEditInlineHint: "当前文字正在 PDF 上直接编辑，样式调整请在右侧属性面板完成。",
      signatureEditorDateValueLabel: "日期值",
      signatureEditorDateFormatLabel: "日期格式",
      signatureEditorFontLabel: "字体",
      signatureEditorFontSans: "无衬线",
      signatureEditorFontSerif: "衬线",
      signatureEditorFontMono: "等宽",
      signatureEditorFontSizeLabel: "字号",
      signatureEditorColorLabel: "颜色",
      signatureEditorResizeLabel: "调整元素大小",
      signatureEditorSwapSignature: "更换签名",
      acknowledgeSuffix: "这个工作流在运行前需要你明确确认处理说明。",
      runTool: "运行工具",
      running: "处理中...",
      results: "结果",
      downloadPrefix: "下载",
      aiNextSteps: "AI 增强下一步",
      warningsTitle: "提示",
      warningsExpand: "展开全部",
      warningsCollapse: "收起",
      emptyResult: "运行工作流后，你会在这里看到可下载结果和 AI 增强后续建议。",
      noFiles: "请至少添加一个文件后再继续。",
      needsAcknowledgement: "请先确认处理说明。",
      needsPro: "这个工作流需要专业版。你可以前往账单页升级计划。",
      anonymousLimit: "你已经达到这个工作流的匿名日使用上限，请登录或升级后继续。",
      toolFailed: "工作流未能完成。",
      aiNeedsPro: "这个 AI 动作在当前版本需要专业版。",
      aiFailed: "AI 动作执行失败。",
      aiActionLabels: {
        "summarize-document": "生成文档摘要",
        "translate-document": "翻译文档",
        "clean-up-ocr": "清理 OCR 文本",
        "suggest-next-step": "推荐下一步"
      }
    },
    theme: {
      switchToDark: "切换到深色主题",
      switchToLight: "切换到浅色主题"
    },
    toolCard: {
      secondaryUtility: "次级工具",
      documentWorkflow: "文档工作流"
    },
    history: {
      empty: "还没有工作流历史记录。运行一次工具后，最近活动会显示在这里。",
      title: "历史记录",
      body: "在接入后端历史索引之前，这个首版原型会先保存在本地。",
      openBilling: "打开账单",
      openHistory: "查看完整历史",
      recentHistory: "最近工作流历史",
      localStorageNote: "登录后的历史记录会从 Supabase 支持的工作区读取。",
      currentPlan: "当前计划",
      planManagement: "计划管理",
      switchToFree: "切换到免费版",
      switchToPro: "切换到专业版",
      demoWorkspace: "工作区",
      maxFileSize: "最大文件大小",
      historyRetention: "历史保留期",
      ocrEnabled: "OCR",
      ocrUpgrade: "升级到专业版",
      billingBody: "管理你当前的计划、发起 Paddle Checkout，并查看同步后的权限状态。"
    },
    billing: {
      eyebrow: "订阅状态",
      title: "选择与你文档工作负载相匹配的计划。",
      body: "免费版覆盖 browser-first 的基础能力。专业版解锁 OCR、AI 增强后续动作、更高限制和更长历史记录。",
      availableNowTitle: "现在会立即变化的能力",
      demoTitle: "真实支付链路",
      demoBody: "升级会打开 Paddle Checkout，专业版权限会在 webhook 同步完成后生效。",
      futureTitle: "当前已包含",
      futureBody: "Paddle Checkout、账单门户、订阅同步，以及自助支付管理。",
      freeSummary: "browser-first 基础能力",
      proSummary: "AI 增强重度工作流",
      currentPlanCta: "当前方案",
      upgradeCta: "升级到专业版",
      manageSubscriptionCta: "管理订阅",
      recommendedBadge: "推荐",
      currentBadge: "当前生效",
      includedLabel: "已包含",
      notIncludedLabel: "未包含",
      aiCreditsLabel: "AI 积分",
      batchLabel: "批量工作流",
      daysSuffix: " 天",
      valueSeparator: "：",
      checkoutUnavailable: "当前无法打开 Paddle Checkout。请先检查账单环境变量后再试。",
      checkoutSyncing: "支付已完成，正在同步你的订阅状态。",
      portalUnavailable: "这个账号暂时还没有可用的账单门户入口。",
      syncingNotice: "Paddle 确认付款后，账单状态通常会在几秒内同步完成。"
    },
    legal: {
      privacyExtra: "支持 browser-first 的工具会把文件内容保留在设备上。混合或服务端辅助工作流在使用前一定会明确披露。",
      helpItems: [
        "本地工具会在浏览器里运行，并尽量避免上传支持的文件类型。",
        "混合或服务端辅助工具需要先明确确认处理方式。",
        "专业版会解锁 OCR 和 AI 增强后续动作。"
      ],
      termsExtra: "首发功能当前作为评估版提供。请在分享、签署或归档前仔细检查输出文档。"
    }
  }
};

export function getUiCopy(locale: LocaleCode) {
  return uiCopy[locale];
}
