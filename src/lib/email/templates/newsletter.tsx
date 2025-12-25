/**
 * Newsletter Email Template
 */

import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { emailConfig } from "../email-urls";

interface NewsletterEmailProps {
  subject: string;
  content: string;
  previewText?: string;
}

export function NewsletterEmail({
  subject,
  content,
  previewText,
}: NewsletterEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>{previewText || subject}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header with Logo */}
          <Section style={header}>
            <Img
              src={emailConfig.logoUrl}
              alt={emailConfig.siteName}
              width="150"
              height="auto"
              style={logo}
            />
          </Section>

          {/* Content */}
          <Section style={contentSection}>
            <div dangerouslySetInnerHTML={{ __html: content }} />
          </Section>

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              You are receiving this email because you subscribed to our
              newsletter.
            </Text>
            <Text style={footerLinks}>
              <Link href={emailConfig.account} style={link}>
                Manage Preferences
              </Link>
              {" | "}
              <Link href={emailConfig.unsubscribe} style={link}>
                Unsubscribe
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "0",
  maxWidth: "600px",
  borderRadius: "8px",
  overflow: "hidden",
};

const header = {
  backgroundColor: "#070707",
  padding: "24px",
  textAlign: "center" as const,
};

const logo = {
  margin: "0 auto",
};

const contentSection = {
  padding: "32px 24px",
};

const footer = {
  backgroundColor: "#f9fafb",
  padding: "24px",
  textAlign: "center" as const,
};

const footerText = {
  color: "#8898aa",
  fontSize: "12px",
  margin: "0 0 8px",
};

const footerLinks = {
  color: "#8898aa",
  fontSize: "12px",
};

const link = {
  color: "#CB0000",
  textDecoration: "underline",
};

export default NewsletterEmail;
