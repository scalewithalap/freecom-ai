/**
 * Welcome Email Template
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
import { emailConfig } from "../email-urls";

interface WelcomeEmailProps {
  firstName?: string;
  isSubscriber?: boolean;
  primaryColor?: string;
}

export function WelcomeEmail({
  firstName = "there",
  isSubscriber = false,
  primaryColor = "#CB0000",
}: WelcomeEmailProps) {
  const buttonStyle = { ...button, backgroundColor: primaryColor };
  const linkStyle = { ...link, color: primaryColor };

  return (
    <Html>
      <Head />
      <Preview>
        Welcome to {emailConfig.siteName}!{" "}
        {isSubscriber
          ? "Your subscription is active."
          : "Start exploring our products."}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>
            Welcome to {emailConfig.siteName}! 🎉
          </Heading>

          <Text style={paragraph}>Hey {firstName},</Text>

          <Text style={paragraph}>
            {isSubscriber
              ? `Thank you for subscribing! You now have access to premium benefits including exclusive discounts, priority support, and subscriber-only products.`
              : `Thank you for joining ${emailConfig.siteName}! We're excited to help you worry less, execute smarter, and grow faster.`}
          </Text>

          <Section style={ctaSection}>
            <Button style={buttonStyle} href={emailConfig.shop}>
              Explore Our Shop
            </Button>
          </Section>

          <Hr style={hr} />

          <Text style={footer}>
            Questions? Reply to this email – we are here to help!
          </Text>

          <Text style={footerLinks}>
            <Link href={emailConfig.home} style={linkStyle}>
              Website
            </Link>
            {" | "}
            <Link href={emailConfig.shop} style={linkStyle}>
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

const ctaSection = {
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
  textAlign: "center" as const,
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

export default WelcomeEmail;
