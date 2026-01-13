/**
 * Subscription Payment Failed Email Template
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

interface SubscriptionPaymentFailedEmailProps {
  customerName?: string;
  gracePeriodEndsAt?: string;
  primaryColor?: string;
}

const baseUrl = siteConfig.url;

export function SubscriptionPaymentFailedEmail({
  customerName,
  gracePeriodEndsAt,
  primaryColor = "#CB0000",
}: SubscriptionPaymentFailedEmailProps) {
  const name = customerName || "Member";
  const buttonStyle = { ...button, backgroundColor: primaryColor };
  const headingStyle = { ...heading, color: primaryColor };
  const linkStyle = { ...link, color: primaryColor };

  let gracePeriodDate = "7 days";
  if (gracePeriodEndsAt) {
    try {
      gracePeriodDate = new Date(gracePeriodEndsAt).toLocaleDateString(
        "en-US",
        {
          month: "long",
          day: "numeric",
          year: "numeric",
        }
      );
    } catch {
      gracePeriodDate = "7 days";
    }
  }

  return (
    <Html>
      <Head />
      <Preview>
        Action required: Your payment failed - update your payment method!
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={headingStyle}>⚠️ Payment Failed</Heading>

          <Text style={paragraph}>Dear {name},</Text>

          <Text style={paragraph}>
            We tried to charge your payment method for your {siteConfig.name}
            Premium subscription, but the payment failed.
          </Text>

          <Text style={warningBox}>
            <strong>Important:</strong> Your subscription will be cancelled on{" "}
            <strong>{gracePeriodDate}</strong> if we can&apos;t process your
            payment.
          </Text>

          <Text style={paragraph}>
            To keep your Premium benefits, please update your payment method:
          </Text>

          <Section style={buttonContainer}>
            <Button style={buttonStyle} href={`${baseUrl}/account`}>
              Update Payment Method
            </Button>
          </Section>

          <Hr style={hr} />

          <Text style={paragraph}>
            <strong>Why did my payment fail?</strong>
          </Text>

          <Text style={listItem}>• Your card may have expired</Text>
          <Text style={listItem}>• There may be insufficient funds</Text>
          <Text style={listItem}>
            • Your bank may have declined the transaction
          </Text>

          <Text style={paragraph}>
            If you need help, just reply to this email and we&apos;ll assist
            you.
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
  color: "#CB0000",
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

const warningBox = {
  backgroundColor: "#FEF3CD",
  border: "1px solid #FFC107",
  borderRadius: "8px",
  padding: "16px",
  color: "#856404",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "24px 0",
};

const listItem = {
  color: "#555555",
  fontSize: "16px",
  lineHeight: "26px",
  margin: "4px 0",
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

export default SubscriptionPaymentFailedEmail;
