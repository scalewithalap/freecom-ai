# System Requirements

To run UniStack successfully, you need the following accounts and tools.

## Development Tools

- **Node.js**: Version 18.17 or later.
- **Package Manager**: npm, pnpm, or yarn.
- **Git**: For version control.

## Service Accounts

You will need API keys from the following services. Most offer free tiers for development.

### 1. Supabase (Database)
- **Required**: Project URL, Anon Key, Service Role Key.
- **Website**: [supabase.com](https://supabase.com)
- **Usage**: Stores user data, products, orders, and subscriptions.

### 2. Clerk (Authentication)
- **Required**: Publishable Key, Secret Key.
- **Website**: [clerk.com](https://clerk.com)
- **Usage**: User signup, login, and profile management.

### 3. Paddle (Payments)
- **Required**: Client Token, API Key, Webhook Secret.
- **Website**: [paddle.com](https://paddle.com)
- **Usage**: Handling payments for products and subscriptions. UniStack supports Paddle Sandbox for testing.

### 4. AWS SES (Email)
- **Required**: Access Key ID, Secret Access Key, Verified Domain.
- **Website**: [aws.amazon.com/ses](https://aws.amazon.com/ses)
- **Usage**: Sending transactional emails (receipts, magic links) and marketing campaigns.

### 5. Google AI Studio (AI Features)
- **Required**: Gemini API Key.
- **Website**: [aistudio.google.com](https://aistudio.google.com)
- **Usage**: Powering AI modules and content generation features.

### 6. Serper (Optional)
- **Required**: API Key.
- **Website**: [serper.dev](https://serper.dev)
- **Usage**: Web search capabilities for AI agents.
