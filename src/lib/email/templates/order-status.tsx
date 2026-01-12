/**
 * Order Status Update Email Template
 *
 * Sent when order status changes (refunded, cancelled, etc.)
 */

import {
  Body,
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
import { siteConfig } from "@/lib/site-config";

type OrderStatus = "refunded" | "cancelled" | "completed" | "pending";

interface OrderItem {
  name: string;
  price: number;
}

interface OrderStatusEmailProps {
  orderId: string;
  customerName?: string;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  refundAmount?: number;
  statusMessage?: string;
}

const statusConfig: Record<
  OrderStatus,
  { emoji: string; title: string; color: string }
> = {
  refunded: {
    emoji: "💸",
    title: "Order Refunded",
    color: "#dc2626",
  },
  cancelled: {
    emoji: "❌",
    title: "Order Cancelled",
    color: "#6b7280",
  },
  completed: {
    emoji: "✅",
    title: "Order Completed",
    color: "#16a34a",
  },
  pending: {
    emoji: "⏳",
    title: "Order Pending",
    color: "#ca8a04",
  },
};

export function OrderStatusEmail({
  orderId,
  customerName,
  status,
  items,
  total,
  refundAmount,
  statusMessage,
}: OrderStatusEmailProps) {
  const name = customerName || "there";
  const config = statusConfig[status] || statusConfig.pending;

  const getDefaultMessage = () => {
    switch (status) {
      case "refunded":
        return `Your refund of $${(refundAmount || total).toFixed(2)} has been processed. Please allow 5-10 business days for the funds to appear in your account.`;
      case "cancelled":
        return "Your order has been cancelled. If you did not request this, please contact our support team immediately.";
      case "completed":
        return "Your order has been completed. Your products are ready to download from your account.";
      default:
        return "There has been an update to your order status.";
    }
  };

  const baseUrl = siteConfig.url;

  return (
    <Html>
      <Head />
      <Preview>
        {config.title} - Order #{orderId}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={{ ...heading, color: config.color }}>
            {config.emoji} {config.title}
          </Heading>

          <Text style={paragraph}>Hey {name},</Text>

          <Text style={paragraph}>{statusMessage || getDefaultMessage()}</Text>

          <Section style={orderBox}>
            <Text style={orderTitle}>Order #{orderId}</Text>

            {items.map((item, index) => (
              <Row key={index} style={itemRow}>
                <Column style={itemName}>{item.name}</Column>
                <Column style={itemPrice}>${item.price.toFixed(2)}</Column>
              </Row>
            ))}

            <Hr style={hrSmall} />

            <Row style={totalRow}>
              <Column style={totalLabel}>Original Total</Column>
              <Column style={totalValue}>${total.toFixed(2)}</Column>
            </Row>

            {status === "refunded" && refundAmount && (
              <Row style={totalRow}>
                <Column style={{ ...totalLabel, color: "#dc2626" }}>
                  Refund Amount
                </Column>
                <Column style={{ ...totalValue, color: "#dc2626" }}>
                  -${refundAmount.toFixed(2)}
                </Column>
              </Row>
            )}
          </Section>

          {status === "refunded" && (
            <Section style={infoBox}>
              <Text style={infoText}>
                <strong>Refund Timeline:</strong> Depending on your payment
                method, refunds typically appear within 5-10 business days.
              </Text>
            </Section>
          )}

          <Hr style={hr} />

          <Text style={helpText}>
            <strong>Questions?</strong> Reply to this email and we&apos;ll get
            back to you within 24 hours.
          </Text>

          <Hr style={hr} />

          <Text style={footer}>
            Thank you for being a {siteConfig.name} customer!
            <br />— {siteConfig.teamName}
          </Text>

          <Text style={footerLinks}>
            <Link href={`${baseUrl}`} style={link}>
              Website
            </Link>
            {" | "}
            <Link href={`${baseUrl}/account`} style={link}>
              My Account
            </Link>
            {" | "}
            <Link href={`${baseUrl}/contact`} style={link}>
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

const infoBox = {
  backgroundColor: "#fef3c7",
  borderRadius: "8px",
  padding: "16px",
  margin: "24px 0",
  borderLeft: "4px solid #f59e0b",
};

const infoText = {
  color: "#92400e",
  fontSize: "14px",
  lineHeight: "22px",
  margin: "0",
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

export default OrderStatusEmail;
