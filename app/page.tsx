import { CoreERPApp } from "./CoreERPApp";
import { I18nProvider } from "../lib/i18n";

export const metadata = {
  title: "CoreERP — Gösterge Paneli",
  description: "Satış, satın alma, stok ve muhasebe tek bir bağlantılı çalışma alanında.",
};

export default function Home() {
  return <I18nProvider><CoreERPApp /></I18nProvider>;
}
