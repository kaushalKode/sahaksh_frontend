import { LegalDocumentView } from "../../components/LegalDocumentView";
import { termsContent } from "../../content/legalContent";

export default function TermsPage() {
  return <LegalDocumentView doc={termsContent} variant="terms" />;
}
