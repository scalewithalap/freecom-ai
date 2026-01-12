# AI Modules

UniStack integrates with **Google Gemini** to provide AI capabilities.

## Setup

Ensure `GEMINI_API_KEY` is set in your environment variables. Get it from [Google AI Studio](https://aistudio.google.com).

## Features

### 1. AI Studio
Located at `/ai-studio`. Users can interact with different AI tools defined in the system.

### 2. Generators
The platform includes scaffolding for:
- **Audio Lab**: Text-to-speech or audio processing.
- **Idea Auditor**: Validating business ideas.
- **Growth Engine**: Marketing plan generator.

### 3. Credit System
AI usage consumes "Credits".
- **Logic**: `src/lib/credits/credit-service.ts`
- **Cost**: Each tool can have a defined credit cost.
- **Top-up**: Users buy credit packs to continue using tools.

## Adding New AI Tools

1.  Create a UI component in `src/app/(ai)/...`.
2.  Create a backend handler in `src/app/api/ai/...` that calls the Gemini API.
3.  Deduct credits using `CreditService.deductCredits(userId, amount)`.
