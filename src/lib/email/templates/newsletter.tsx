import * as React from "react";
import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Heading,
  Text,
  Button,
  Hr,
  Img,
  Preview,
} from "@react-email/components";
import { sanitizeEmailContent } from "@/lib/sanitize";

interface NewsletterEmailProps {
  title: string;
  previewText?: string;
  content: string;
  ctaText?: string;
  ctaUrl?: string;
  recipientName?: string;
}

export function NewsletterEmail({
  title,
  previewText,
  content,
  ctaText,
  ctaUrl,
  recipientName,
}: NewsletterEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>{previewText || title}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Img
              src="https://zeroheadache.co/logo.png"
              alt="Zero Headache"
              width="150"
              height="40"
              style={logo}
            />
          </Section>

          {/* Main Content */}
          <Section style={mainContent}>
            {recipientName && (
              <Text style={greeting}>Hey {recipientName},</Text>
            )}

            <Heading style={heading}>{title}</Heading>

            <div
              style={contentStyle}
              dangerouslySetInnerHTML={{
                __html: sanitizeEmailContent(content),
              }}
            />

            {ctaText && ctaUrl && (
              <Section style={ctaSection}>
                <Button href={ctaUrl} style={ctaButton}>
                  {ctaText}
                </Button>
              </Section>
            )}
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              You&apos;re receiving this because you&apos;re a Zero Headache
              subscriber.
            </Text>
            <Text style={footerLinks}>
              <a href="https://zeroheadache.co/account" style={link}>
                Manage Preferences
              </a>
              {" | "}
              <a href="https://zeroheadache.co/unsubscribe" style={link}>
                Unsubscribe
              </a>
            </Text>
            <Text style={copyright}>
              © {new Date().getFullYear()} Zero Headache. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const main = {
  backgroundColor: "#f6f6f6",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
};

const container = {
  margin: "0 auto",
  padding: "40px 20px",
  maxWidth: "600px",
};

const header = {
  textAlign: "center" as const,
  padding: "20px 0",
};

const logo = {
  margin: "0 auto",
};

const mainContent = {
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  padding: "40px",
  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
};

const greeting = {
  fontSize: "16px",
  color: "#666666",
  marginBottom: "20px",
};

const heading = {
  fontSize: "28px",
  fontWeight: "bold",
  color: "#070707",
  marginBottom: "24px",
  lineHeight: 1.3,
};

const contentStyle = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#333333",
};

const ctaSection = {
  textAlign: "center" as const,
  marginTop: "32px",
};

const ctaButton = {
  backgroundColor: "#CB0000",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "bold",
  padding: "14px 32px",
  borderRadius: "8px",
  textDecoration: "none",
  display: "inline-block",
};

const divider = {
  borderColor: "#e6e6e6",
  margin: "32px 0",
};

const footer = {
  textAlign: "center" as const,
};

const footerText = {
  fontSize: "12px",
  color: "#999999",
  marginBottom: "8px",
};

const footerLinks = {
  fontSize: "12px",
  color: "#999999",
  marginBottom: "16px",
};

const link = {
  color: "#CB0000",
  textDecoration: "underline",
};

const copyright = {
  fontSize: "11px",
  color: "#cccccc",
};

export default NewsletterEmail;
