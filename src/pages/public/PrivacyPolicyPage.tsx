import { LegalDocumentView } from "../../components/LegalDocumentView";
import { privacyContent } from "../../content/legalContent";

export default function PrivacyPolicyPage() {
  return <LegalDocumentView doc={privacyContent} variant="privacy" />;
}
