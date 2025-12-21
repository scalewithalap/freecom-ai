/**
 * Order Confirmation Email Template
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
  Row,
  Column,
} from "@react-email/components";

interface OrderItem {
  name: string;
  price: number;
  downloadUrl?: string;
}

interface OrderConfirmationEmailProps {
  orderId: string;
  customerName?: string;
  items: OrderItem[];
  total: number;
}

export function OrderConfirmationEmail({
  orderId,
  customerName,
  items,
  total,
}: OrderConfirmationEmailProps) {
  const name = customerName || "there";

  return (
    <Html>
      <Head />
      <Preview>Your Zero Headache Order #{orderId} is confirmed!</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Order Confirmed! 🎉</Heading>

          <Text style={paragraph}>Hey {name},</Text>

          <Text style={paragraph}>
            Thank you for your purchase! Your order <strong>#{orderId}</strong>{" "}
            has been confirmed and your products are ready to download.
          </Text>

          <Section style={orderBox}>
            <Text style={orderTitle}>Order Summary</Text>

            {items.map((item, index) => (
              <Row key={index} style={itemRow}>
                <Column style={itemName}>{item.name}</Column>
                <Column style={itemPrice}>${item.price.toFixed(2)}</Column>
              </Row>
            ))}

            <Hr style={hrSmall} />

            <Row style={totalRow}>
              <Column style={totalLabel}>Total</Column>
              <Column style={totalValue}>${total.toFixed(2)}</Column>
            </Row>
          </Section>

          <Heading as="h2" style={subheading}>
            Download Your Products
          </Heading>

          <Text style={paragraph}>
            Click the buttons below to download your products. You can also
            access them anytime from your account dashboard.
          </Text>

          {items.map((item, index) => (
            <Section key={index} style={downloadSection}>
              <Text style={downloadName}>{item.name}</Text>
              <Button
                style={button}
                href={item.downloadUrl || "https://zeroheadache.com/account"}
              >
                Download Now
              </Button>
            </Section>
          ))}

          <Hr style={hr} />

          <Text style={helpText}>
            <strong>Need help?</strong> Simply reply to this email and
            we&apos;ll get back to you within 24 hours.
          </Text>

          <Hr style={hr} />

          <Text style={footer}>
            Thank you for choosing Zero Headache!
            <br />— The Zero Headache Team
          </Text>

          <Text style={footerLinks}>
            <Link href="https://zeroheadache.com" style={link}>
              Website
            </Link>
            {" | "}
            <Link href="https://zeroheadache.com/account" style={link}>
              My Account
            </Link>
            {" | "}
            <Link href="https://zeroheadache.com/contact" style={link}>
              Support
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
  fontSize: "20px",
  fontWeight: "600",
  margin: "32px 0 16px",
};

const paragraph = {
  color: "#555555",
  fontSize: "16px",
  lineHeight: "26px",
  margin: "16px 0",
};

const orderBox = {
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 0",
};

const orderTitle = {
  color: "#070707",
  fontSize: "14px",
  fontWeight: "600",
  textTransform: "uppercase" as const,
  margin: "0 0 16px",
};

const itemRow = {
  margin: "8px 0",
};

const itemName = {
  color: "#555555",
  fontSize: "15px",
};

const itemPrice = {
  color: "#555555",
  fontSize: "15px",
  textAlign: "right" as const,
};

const hrSmall = {
  borderColor: "#e6ebf1",
  margin: "16px 0",
};

const totalRow = {
  margin: "8px 0",
};

const totalLabel = {
  color: "#070707",
  fontSize: "16px",
  fontWeight: "600",
};

const totalValue = {
  color: "#070707",
  fontSize: "16px",
  fontWeight: "600",
  textAlign: "right" as const,
};

const downloadSection = {
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  padding: "16px 20px",
  margin: "12px 0",
  textAlign: "center" as const,
};

const downloadName = {
  color: "#070707",
  fontSize: "15px",
  fontWeight: "500",
  margin: "0 0 12px",
};

const button = {
  backgroundColor: "#CB0000",
  borderRadius: "50px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "600",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "12px 24px",
};

const hr = {
  borderColor: "#e6ebf1",
  margin: "32px 0",
};

const helpText = {
  color: "#555555",
  fontSize: "14px",
  lineHeight: "24px",
  backgroundColor: "#f0fdf4",
  padding: "16px",
  borderRadius: "8px",
  borderLeft: "4px solid #22c55e",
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

export default OrderConfirmationEmail;
