/**
 * Post-Purchase Upsell Email Template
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

interface Product {
  name: string;
  description: string;
  price: number;
  url: string;
}

interface PostPurchaseEmailProps {
  firstName?: string;
  purchasedProduct: string;
  recommendations: Product[];
  discountCode?: string;
  discountPercent?: number;
}

export function PostPurchaseEmail({
  firstName,
  purchasedProduct,
  recommendations,
  discountCode = "THANKYOU15",
  discountPercent = 15,
}: PostPurchaseEmailProps) {
  const name = firstName || "there";

  return (
    <Html>
      <Head />
      <Preview>
        Recommended for you: Products that go great with {purchasedProduct}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Level Up Your Purchase! 🚀</Heading>

          <Text style={paragraph}>Hey {name},</Text>

          <Text style={paragraph}>
            Thank you for purchasing <strong>{purchasedProduct}</strong>!
            We&apos;re confident it will help you execute smarter and grow
            faster.
          </Text>

          <Text style={paragraph}>
            Based on your purchase, here are some products that other customers
            found incredibly valuable:
          </Text>

          <Section style={productsSection}>
            {recommendations.map((product, index) => (
              <Section key={index} style={productCard}>
                <Text style={productName}>{product.name}</Text>
                <Text style={productDescription}>{product.description}</Text>
                <Text style={productPrice}>${product.price.toFixed(2)}</Text>
                <Button style={productButton} href={product.url}>
                  Learn More
                </Button>
              </Section>
            ))}
          </Section>

          {discountCode && (
            <Section style={discountBox}>
              <Text style={discountTitle}>
                🎁 Exclusive {discountPercent}% Off!
              </Text>
              <Text style={discountText}>
                As a thank you for your purchase, use code{" "}
                <span style={discountCodeStyle}>{discountCode}</span> at
                checkout for {discountPercent}% off your next order!
              </Text>
              <Button style={button} href={emailConfig.shop}>
                Shop Now
              </Button>
            </Section>
          )}

          <Hr style={hr} />

          <Text style={footer}>
            Questions about your purchase? Reply to this email – we&apos;re here
            to help!
          </Text>

          <Text style={footerLinks}>
            <Link href={emailConfig.home} style={link}>
              Website
            </Link>
            {" | "}
            <Link href={emailConfig.account} style={link}>
              My Account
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

const productsSection = {
  margin: "24px 0",
};

const productCard = {
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  padding: "20px",
  marginBottom: "16px",
  textAlign: "center" as const,
};

const productName = {
  color: "#070707",
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 8px",
};

const productDescription = {
  color: "#666666",
  fontSize: "14px",
  margin: "0 0 12px",
  lineHeight: "20px",
};

const productPrice = {
  color: "#CB0000",
  fontSize: "20px",
  fontWeight: "700",
  margin: "0 0 16px",
};

const productButton = {
  backgroundColor: "#070707",
  borderRadius: "50px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "600",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "10px 24px",
};

const discountBox = {
  backgroundColor: "#fef3c7",
  borderRadius: "8px",
  padding: "24px",
  margin: "24px 0",
  textAlign: "center" as const,
};

const discountTitle = {
  color: "#92400e",
  fontSize: "20px",
  fontWeight: "700",
  margin: "0 0 12px",
};

const discountText = {
  color: "#78350f",
  fontSize: "14px",
  margin: "0 0 16px",
  lineHeight: "22px",
};

const discountCodeStyle = {
  backgroundColor: "#ffffff",
  padding: "4px 8px",
  borderRadius: "4px",
  fontWeight: "700",
  fontFamily: "monospace",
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

export default PostPurchaseEmail;
