---
name: vps-deployment
description: Maintain and deploy the Next.js storefront using the existing VPS workflow.
---

# VPS deployment

## Existing setup

- Deployment script: `scripts/deploy-vps.sh`
- GitHub workflow: `.github/workflows/deploy-vps.yml`
- Production process must preserve SQLite state and uploaded media.
- Review environment variables before changing production configuration.

## Rules

- Never commit `.env`, database credentials, API keys, or generated secrets.
- Keep `DATABASE_URL`, CDN settings, payment settings, and notification settings environment-specific.
- Back up `prisma/dev.db` and `public/uploads` before deployment or database work.
- Build and verify locally before deploying.
- Preserve existing deployment patterns rather than replacing them wholesale.
