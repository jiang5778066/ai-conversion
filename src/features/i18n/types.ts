export type LocaleCode = "en" | "es" | "ja" | "zh";

export type LocaleConfig = {
  code: LocaleCode;
  label: string;
  isDefault: boolean;
  enabled: boolean;
};
