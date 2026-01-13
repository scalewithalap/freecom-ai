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
} from "@react-email/components";
import { emailConfig } from "../email-urls";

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
  discountAmount?: number;
  discountCode?: string;
  primaryColor?: string;
}

export function OrderConfirmationEmail({
  orderId,
  customerName = "Customer",
  items,
  total,
  discountAmount,
  discountCode,
  primaryColor = "#CB0000",
}: OrderConfirmationEmailProps) {
  const buttonStyle = { ...button, backgroundColor: primaryColor };
  const downloadButtonStyle = {
    ...downloadButton,
    backgroundColor: primaryColor,
  };
  const linkStyle = { ...link, color: primaryColor };

  return (
    <Html>
      <Head />
      <Preview>
        Your order #{orderId} is confirmed! Access your downloads now.
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Order Confirmed! 🎉</Heading>

          <Text style={paragraph}>Hey {customerName},</Text>

          <Text style={paragraph}>
            Thank you for your purchase! Your order <strong>#{orderId}</strong>{" "}
            has been confirmed. You can access your downloads immediately.
          </Text>

          {/* Order Summary */}
          <Section style={orderBox}>
            <Text style={orderTitle}>Order Summary</Text>
            {items.map((item, index) => (
              <Section key={index} style={itemRow}>
                <Text style={itemName}>{item.name}</Text>
                <Text style={itemPrice}>${item.price.toFixed(2)}</Text>
                {item.downloadUrl && (
                  <Button style={downloadButtonStyle} href={item.downloadUrl}>
                    Download
                  </Button>
                )}
              </Section>
            ))}

            <Hr style={divider} />

            {discountAmount && discountAmount > 0 && (
              <Section style={discountRow}>
                <Text style={discountLabel}>
                  Discount {discountCode && `(${discountCode})`}
                </Text>
                <Text style={discountValue}>-${discountAmount.toFixed(2)}</Text>
              </Section>
            )}

            <Section style={totalRow}>
              <Text style={totalLabel}>Total</Text>
              <Text style={totalValue}>${total.toFixed(2)}</Text>
            </Section>
          </Section>

          <Section style={ctaSection}>
            <Button style={buttonStyle} href={emailConfig.account}>
              Access Your Downloads
            </Button>
          </Section>

          <Hr style={hr} />

          <Text style={footer}>
            Questions about your order? Reply to this email – we&apos;re here to
            help!
          </Text>

          <Text style={footerLinks}>
            <Link href={emailConfig.home} style={linkStyle}>
              Website
            </Link>
            {" | "}
            <Link href={emailConfig.account} style={linkStyle}>
              My Account
            </Link>
            {" | "}
            <Link href={emailConfig.contact} style={linkStyle}>
              Contact Support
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

const orderBox = {
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  padding: "24px",
  margin: "24px 0",
};

const orderTitle = {
  color: "#070707",
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 16px",
};

const itemRow = {
  marginBottom: "12px",
};

const itemName = {
  color: "#070707",
  fontSize: "16px",
  fontWeight: "500",
  margin: "0 0 4px",
};

const itemPrice = {
  color: "#666666",
  fontSize: "14px",
  margin: "0 0 8px",
};

const downloadButton = {
  backgroundColor: "#CB0000",
  borderRadius: "50px",
  color: "#ffffff",
  fontSize: "12px",
  fontWeight: "600",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "8px 16px",
};

const divider = {
  borderColor: "#e5e7eb",
  margin: "16px 0",
};

const discountRow = {
  display: "flex",
  justifyContent: "space-between",
  marginBottom: "8px",
};

const discountLabel = {
  color: "#16a34a",
  fontSize: "14px",
  margin: "0",
};

const discountValue = {
  color: "#16a34a",
  fontSize: "14px",
  fontWeight: "600",
  margin: "0",
};

const totalRow = {
  display: "flex",
  justifyContent: "space-between",
};

const totalLabel = {
  color: "#070707",
  fontSize: "16px",
  fontWeight: "600",
  margin: "0",
};

const totalValue = {
  color: "#070707",
  fontSize: "18px",
  fontWeight: "700",
  margin: "0",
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

export default OrderConfirmationEmail;
