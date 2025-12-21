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

interface WelcomeEmailProps {
  firstName?: string;
}

export function WelcomeEmail({ firstName }: WelcomeEmailProps) {
  const name = firstName || "there";

  return (
    <Html>
      <Head />
      <Preview>Welcome to Zero Headache - Premium Digital Resources</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Welcome to Zero Headache! 🚀</Heading>

          <Text style={paragraph}>Hey {name},</Text>

          <Text style={paragraph}>
            Thanks for joining the Zero Headache community! You&apos;re now part
            of a group of ambitious entrepreneurs who value execution over
            perfection.
          </Text>

          <Text style={paragraph}>
            Here&apos;s what you can expect from us:
          </Text>

          <Text style={listItem}>
            ✅ Exclusive tips on building and scaling your business
          </Text>
          <Text style={listItem}>
            ✅ Early access to new products and features
          </Text>
          <Text style={listItem}>
            ✅ Special discounts and limited-time offers
          </Text>

          <Section style={buttonContainer}>
            <Button style={button} href="https://zeroheadache.com/shop">
              Browse Our Products
            </Button>
          </Section>

          <Hr style={hr} />

          <Text style={footer}>
            If you have any questions, just reply to this email. We read every
            message.
          </Text>

          <Text style={footer}>
            Best,
            <br />
            The Zero Headache Team
          </Text>

          <Hr style={hr} />

          <Text style={footerLinks}>
            <Link href="https://zeroheadache.com" style={link}>
              Website
            </Link>
            {" | "}
            <Link href="https://zeroheadache.com/shop" style={link}>
              Shop
            </Link>
            {" | "}
            <Link href="{{{unsubscribe_url}}}" style={link}>
              Unsubscribe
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

export default WelcomeEmail;
