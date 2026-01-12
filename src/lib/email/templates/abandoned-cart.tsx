/**
 * Abandoned Cart Email Template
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
  Img,
} from "@react-email/components";
import { emailConfig } from "../email-urls";
import { siteConfig } from "@/lib/site-config";

interface CartItem {
  name: string;
  price: number;
  image?: string;
}

interface AbandonedCartEmailProps {
  firstName?: string;
  items: CartItem[];
  total: number;
  cartUrl?: string;
}

export function AbandonedCartEmail({
  firstName,
  items,
  total,
  cartUrl,
}: AbandonedCartEmailProps) {
  const name = firstName || "there";
  const finalCartUrl = cartUrl || emailConfig.cart;

  return (
    <Html>
      <Head />
      <Preview>
        You left something behind! Complete your purchase at {siteConfig.name}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>You Left Something Behind! 🛒</Heading>

          <Text style={paragraph}>Hey {name},</Text>

          <Text style={paragraph}>
            We noticed you were checking out some of our products but
            didn&apos;t complete your purchase. No worries – your cart is
            waiting for you!
          </Text>

          <Section style={cartBox}>
            <Text style={cartTitle}>Your Cart</Text>

            {items.map((item, index) => (
              <Section key={index} style={itemRow}>
                {item.image && (
                  <Img
                    src={item.image}
                    alt={item.name}
                    width={60}
                    height={60}
                    style={itemImage}
                  />
                )}
                <Text style={itemName}>{item.name}</Text>
                <Text style={itemPrice}>${item.price.toFixed(2)}</Text>
              </Section>
            ))}

            <Hr style={hrSmall} />

            <Section style={totalRow}>
              <Text style={totalLabel}>Total</Text>
              <Text style={totalValue}>${total.toFixed(2)}</Text>
            </Section>
          </Section>

          <Section style={buttonContainer}>
            <Button style={button} href={finalCartUrl}>
              Complete Your Purchase
            </Button>
          </Section>

          <Text style={urgencyText}>
            ⏰ Don&apos;t miss out! Your cart items may sell out.
          </Text>

          <Hr style={hr} />

          <Text style={footer}>
            Need help? Reply to this email and we&apos;ll assist you.
          </Text>

          <Text style={footerLinks}>
            <Link href={emailConfig.home} style={link}>
              Website
            </Link>
            {" | "}
            <Link href={emailConfig.shop} style={link}>
              Shop
            </Link>
            {" | "}
            <Link href={emailConfig.unsubscribe} style={link}>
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

const cartBox = {
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 0",
};

const cartTitle = {
  color: "#070707",
  fontSize: "14px",
  fontWeight: "600",
  textTransform: "uppercase" as const,
  margin: "0 0 16px",
};

const itemRow = {
  display: "flex",
  alignItems: "center",
  margin: "12px 0",
};

const itemImage = {
  borderRadius: "4px",
  marginRight: "12px",
};

const itemName = {
  color: "#555555",
  fontSize: "15px",
  flex: "1",
  margin: "0",
};

const itemPrice = {
  color: "#070707",
  fontSize: "15px",
  fontWeight: "600",
  margin: "0",
};

const hrSmall = {
  borderColor: "#e6ebf1",
  margin: "16px 0",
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
  color: "#CB0000",
  fontSize: "18px",
  fontWeight: "700",
  margin: "0",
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

const urgencyText = {
  color: "#CB0000",
  fontSize: "14px",
  textAlign: "center" as const,
  fontWeight: "500",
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

export default AbandonedCartEmail;
