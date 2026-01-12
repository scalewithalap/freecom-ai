# Quick Start Guide

Welcome to **UniStack**! This guide will get you up and running with your own AI SaaS and digital products marketplace in minutes.

## Overview

UniStack is a production-ready Next.js boilerplate that includes:
- **Authentication**: Clerk
- **Payments**: Paddle
- **Database**: Supabase
- **Email**: AWS SES
- **AI**: Google Gemini
- **UI**: Tailwind CSS + shadcn/ui

## Prerequisites

Before you begin, ensure you have:
- Node.js 18+ installed
- npm or pnpm installed
- A code editor (VS Code recommended)

## Installation

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd unistack
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    # or
    pnpm install
    ```

3.  **Setup Environment Variables:**
    Copy the example environment file and fill in your keys (see [First Launch](./first-launch.md) for details).
    ```bash
    cp env.example .env.local
    ```

4.  **Run the development server:**
    ```bash
    npm run dev
    ```

5.  **Visit the app:**
    Open [http://localhost:3000](http://localhost:3000) to see your store.

## Next Steps

- [Configure Environment Variables](../configuration/environment-variables.md)
- [Setup Payment Gateway](../configuration/payment-setup.md)
- [Customize Branding](../configuration/site-branding.md)
