import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import * as React from "react";
import { siteConfig } from "@/lib/site-config";

interface CartRecoveryEmailProps {
  customerEmail: string;
  cartItems: Array<{
    id: string;
    name: string;
    price: number;
    quantity?: number;
  }>;
  cartTotal: number;
  recoveryUrl: string;
  emailType: "saved" | "reminder" | "last_chance";
}

export function CartRecoveryEmail({
  customerEmail,
  cartItems,
  cartTotal,
  recoveryUrl,
  emailType,
}: CartRecoveryEmailProps) {
  const titles = {
    saved: "Your Cart Has Been Saved!",
    reminder: "Your Cart is Waiting For You",
    last_chance: "Last Chance to Complete Your Purchase!",
  };

  const previewTexts = {
    saved: "We've saved your cart - continue shopping whenever you're ready",
    reminder: "Don't forget - your selected items are still in your cart",
    last_chance: "Complete your purchase before your cart expires",
  };

  const baseUrl = siteConfig.url;

  return (
    <Html>
      <Head />
      <Preview>{previewTexts[emailType]}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Img
              src={siteConfig.assets.logo}
              alt={siteConfig.name}
              width="150"
              style={logo}
            />
          </Section>

          {/* Main Content */}
          <Section style={content}>
            <Heading style={heading}>{titles[emailType]}</Heading>

            {emailType === "saved" && (
              <Text style={paragraph}>
                Hi there! We&apos;ve saved your cart at {siteConfig.name}. You
                can return anytime to complete your purchase using the link
                below.
              </Text>
            )}

            {emailType === "reminder" && (
              <Text style={paragraph}>
                Hi there! Looks like you left some great items in your cart.
                Don&apos;t miss out on these premium digital products!
              </Text>
            )}

            {emailType === "last_chance" && (
              <Text style={paragraph}>
                Hi! This is your last reminder - your saved cart will expire
                soon. Complete your purchase now and get instant access to your
                products.
              </Text>
            )}

            {/* Cart Items */}
            <Section style={cartSection}>
              <Heading as="h3" style={sectionTitle}>
                Your Cart Items
              </Heading>
              {cartItems.map((item, index) => (
                <Section key={index} style={cartItem}>
                  <Text style={itemName}>{item.name}</Text>
                  <Text style={itemPrice}>
                    ${item.price.toFixed(2)}
                    {item.quantity && item.quantity > 1
                      ? ` x ${item.quantity}`
                      : ""}
                  </Text>
                </Section>
              ))}
              <Hr style={divider} />
              <Section style={totalSection}>
                <Text style={totalLabel}>Total:</Text>
                <Text style={totalAmount}>${cartTotal.toFixed(2)}</Text>
              </Section>
            </Section>

            {/* CTA Button */}
            <Section style={ctaSection}>
              <Button style={primaryButton} href={recoveryUrl}>
                {emailType === "saved"
                  ? "Continue Shopping"
                  : "Complete Your Purchase"}
              </Button>
            </Section>

            {emailType !== "saved" && (
              <Text style={urgencyText}>
                ⚡ Get instant access to your digital products
              </Text>
            )}
          </Section>

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              You&apos;re receiving this email because a cart was saved for{" "}
              {customerEmail} at {siteConfig.name}.
            </Text>
            <Text style={footerText}>
              <Link href={`${baseUrl}`} style={footerLink}>
                Visit Store
              </Link>{" "}
              •{" "}
              <Link href={`${baseUrl}/unsubscribe`} style={footerLink}>
                Unsubscribe
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "40px auto",
  padding: "0",
  borderRadius: "8px",
  maxWidth: "600px",
  overflow: "hidden" as const,
  boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
};

const header = {
  backgroundColor: "#070707",
  padding: "24px",
  textAlign: "center" as const,
};

const logo = {
  margin: "0 auto",
};

const content = {
  padding: "32px",
};

const heading = {
  color: "#070707",
  fontSize: "24px",
  fontWeight: "bold",
  margin: "0 0 16px",
  textAlign: "center" as const,
};

const paragraph = {
  color: "#4a5568",
  fontSize: "16px",
  lineHeight: "24px",
  margin: "0 0 24px",
  textAlign: "center" as const,
};

const cartSection = {
  backgroundColor: "#f7fafc",
  borderRadius: "8px",
  padding: "20px",
  margin: "24px 0",
};

const sectionTitle = {
  color: "#070707",
  fontSize: "14px",
  fontWeight: "600",
  margin: "0 0 16px",
  textTransform: "uppercase" as const,
  letterSpacing: "0.5px",
};

const cartItem = {
  display: "flex",
  justifyContent: "space-between",
  padding: "8px 0",
  borderBottom: "1px solid #e2e8f0",
};

const itemName = {
  color: "#070707",
  fontSize: "14px",
  fontWeight: "500",
  margin: "0",
};

const itemPrice = {
  color: "#CB0000",
  fontSize: "14px",
  fontWeight: "600",
  margin: "0",
};

const divider = {
  borderColor: "#e2e8f0",
  margin: "16px 0",
};

const totalSection = {
  display: "flex",
  justifyContent: "space-between",
  padding: "8px 0",
};

const totalLabel = {
  color: "#070707",
  fontSize: "16px",
  fontWeight: "bold",
  margin: "0",
};

const totalAmount = {
  color: "#CB0000",
  fontSize: "20px",
  fontWeight: "bold",
  margin: "0",
};

const ctaSection = {
  textAlign: "center" as const,
  margin: "24px 0",
};

const primaryButton = {
  backgroundColor: "#CB0000",
  borderRadius: "8px",
  color: "#ffffff",
  display: "inline-block",
  fontSize: "16px",
  fontWeight: "bold",
  padding: "14px 32px",
  textDecoration: "none",
};

const urgencyText = {
  color: "#F5A623",
  fontSize: "14px",
  fontWeight: "600",
  textAlign: "center" as const,
  margin: "16px 0 0",
};

const footer = {
  backgroundColor: "#f7fafc",
  padding: "24px",
  textAlign: "center" as const,
};

const footerText = {
  color: "#718096",
  fontSize: "12px",
  lineHeight: "20px",
  margin: "0 0 8px",
};

const footerLink = {
  color: "#CB0000",
  textDecoration: "none",
};

export default CartRecoveryEmail;
