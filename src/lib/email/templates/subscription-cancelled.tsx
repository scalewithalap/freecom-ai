/**
 * Subscription Cancelled Email Template
 */

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import { siteConfig } from "@/lib/site-config";

interface SubscriptionCancelledEmailProps {
  customerName?: string;
  primaryColor?: string;
}

const baseUrl = siteConfig.url;

export function SubscriptionCancelledEmail({
  customerName,
  primaryColor = "#CB0000",
}: SubscriptionCancelledEmailProps) {
  const name = customerName || "Member";
  const buttonStyle = { ...button, backgroundColor: primaryColor };
  const linkStyle = { ...link, color: primaryColor };

  return (
    <Html>
      <Head />
      <Preview>
        Your {siteConfig.name} Premium subscription has been cancelled
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Subscription Cancelled</Heading>

          <Text style={paragraph}>Hey {name},</Text>

          <Text style={paragraph}>
            We&apos;re sorry to see you go! Your {siteConfig.name} Premium
            subscription has been cancelled as requested.
          </Text>

          <Text style={paragraph}>
            <strong>What happens now:</strong>
          </Text>

          <Text style={listItem}>
            ❌ Your subscriber discount will no longer apply at checkout
          </Text>
          <Text style={listItem}>
            ❌ Access to subscriber-exclusive products will be removed
          </Text>
          <Text style={listItem}>
            ✅ Your previous purchases remain available in your account
          </Text>

          <Hr style={hr} />

          <Text style={paragraph}>
            Changed your mind? You can resubscribe anytime to get your benefits
            back!
          </Text>

          <Section style={buttonContainer}>
            <Button style={buttonStyle} href={`${baseUrl}/account`}>
              Resubscribe to Premium
            </Button>
          </Section>

          <Text style={footer}>
            If you have any feedback on why you cancelled, we&apos;d love to
            hear it. Just reply to this email.
          </Text>

          <Text style={footer}>
            Best,
            <br />
            {siteConfig.teamName}
          </Text>

          <Hr style={hr} />

          <Text style={footerLinks}>
            <Link href={`${baseUrl}`} style={linkStyle}>
              Website
            </Link>
            {" | "}
            <Link href={`${baseUrl}/shop`} style={linkStyle}>
              Shop
            </Link>
          </Text>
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
  padding: "40px 20px",
  maxWidth: "600px",
  borderRadius: "8px",
};

const heading = {
  color: "#070707",
  fontSize: "28px",
  fontWeight: "700",
  textAlign: "center" as const,
  margin: "0 0 30px",
};

const paragraph = {
  color: "#555555",
  fontSize: "16px",
  lineHeight: "26px",
  margin: "16px 0",
};

const listItem = {
  color: "#555555",
  fontSize: "16px",
  lineHeight: "26px",
  margin: "8px 0",
  paddingLeft: "8px",
};

const buttonContainer = {
  textAlign: "center" as const,
  margin: "32px 0",
};

const button = {
  backgroundColor: "#CB0000",
  borderRadius: "50px",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "600",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "14px 32px",
};

const hr = {
  borderColor: "#e6ebf1",
  margin: "32px 0",
};

const footer = {
  color: "#8898aa",
  fontSize: "14px",
  lineHeight: "24px",
};

const footerLinks = {
  color: "#8898aa",
  fontSize: "12px",
  textAlign: "center" as const,
};

const link = {
  color: "#CB0000",
  textDecoration: "underline",
};

export default SubscriptionCancelledEmail;
