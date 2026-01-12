# Deployment Guide

UniStack is built on Next.js, making it easy to deploy to Vercel or any container-based hosting.

## Deploy to Vercel (Recommended)

The easiest way to deploy is using the Vercel Platform.

1.  **Push your code to GitHub/GitLab/Bitbucket.**
2.  **Import your project into Vercel.**
3.  **Configure Environment Variables:**
    - Copy all values from your local `.env.local` to the Vercel Environment Variables settings.
    - **Important**: Ensure `NEXT_PUBLIC_SITE_URL` matches your Vercel production domain (e.g., `https://your-project.vercel.app`).
4.  **Deploy:** Click "Deploy". Vercel will build and start your application.

### Vercel Function Region
If your Supabase database is in a specific region (e.g., `us-east-1`), configure your Vercel Serverless Functions to run in the same region for optimal performance.

## Generic Deployment (Docker/Node.js)

You can deploy UniStack to any provider that supports Node.js (Railway, Render, DigitalOcean, etc.).

### Build Command
```bash
npm run build
```

### Start Command
```bash
npm run start
```

### Environment Variables
Ensure all environment variables defined in `env.example` are set in your production environment.

### Port
By default, Next.js runs on port 3000. You can change this using the `PORT` environment variable if needed.
