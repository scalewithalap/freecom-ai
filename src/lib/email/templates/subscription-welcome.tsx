/**
 * Subscription Welcome Email Template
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

interface SubscriptionWelcomeEmailProps {
  customerName?: string;
  primaryColor?: string;
}

const baseUrl = siteConfig.url;

export function SubscriptionWelcomeEmail({
  customerName,
  primaryColor = "#CB0000",
}: SubscriptionWelcomeEmailProps) {
  const name = customerName || "Premium Member";
  const buttonStyle = { ...button, backgroundColor: primaryColor };
  const linkStyle = { ...link, color: primaryColor };

  return (
    <Html>
      <Head />
      <Preview>
        Welcome to {siteConfig.name} Premium! Your exclusive benefits are now
        active.
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Welcome to Premium! 🎉</Heading>

          <Text style={paragraph}>Hey {name},</Text>

          <Text style={paragraph}>
            Thank you for becoming a {siteConfig.name} Premium member! Your
            subscription is now active and you have access to all the exclusive
            benefits.
          </Text>

          <Text style={subheading}>Your Premium Benefits:</Text>

          <Text style={listItem}>
            ⭐ <strong>10% discount</strong> on all products and bundles
          </Text>
          <Text style={listItem}>
            🔒 <strong>Access to exclusive products</strong> not available to
            regular users
          </Text>
          <Text style={listItem}>
            🚀 <strong>Priority support</strong> - get faster responses from our
            team
          </Text>
          <Text style={listItem}>
            📬 <strong>Early access</strong> to new product releases
          </Text>

          <Section style={buttonContainer}>
            <Button style={buttonStyle} href={`${baseUrl}/shop`}>
              Start Shopping with Your Extra Discount
            </Button>
          </Section>

          <Hr style={hr} />

          <Text style={paragraph}>
            Your subscriber discount will be automatically applied at checkout.
            No code needed!
          </Text>

          <Text style={footer}>
            If you have any questions about your subscription, just reply to
            this email.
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
            <Link href={`${baseUrl}/account`} style={linkStyle}>
              Manage Subscription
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

const subheading = {
  color: "#070707",
  fontSize: "18px",
  fontWeight: "600",
  margin: "24px 0 16px",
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

export default SubscriptionWelcomeEmail;
