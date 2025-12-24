# Ubuntu Cron Job Setup Guide

This document explains how to set up cron jobs on Ubuntu to trigger the API endpoints for email automation.

## Prerequisites

1. Your Next.js app is deployed and accessible via a public URL
2. You have SSH access to your Ubuntu server
3. `curl` is installed (usually pre-installed)

## Environment Setup

First, set up the `CRON_SECRET` environment variable in your `.env` file:

```bash
CRON_SECRET=your-secure-random-string-here
```

Generate a secure random string:

```bash
openssl rand -hex 32
```

## Cron Endpoints

Your application has the following cron endpoints:

| Endpoint                     | Purpose                                        | Recommended Schedule |
| ---------------------------- | ---------------------------------------------- | -------------------- |
| `/api/cron/email-automation` | Drip campaigns, workflows, scheduled campaigns | Every 15 minutes     |
| `/api/cron/email-sequences`  | Welcome/post-purchase email sequences          | Every hour           |
| `/api/cron/abandoned-cart`   | Abandoned cart reminders                       | Every 30 minutes     |

## Setting Up Cron Jobs

### Step 1: Create the Cron Script

Create a script file to handle the cron requests:

```bash
sudo nano /opt/zeroheadache/run-crons.sh
```

Add the following content:

```bash
#!/bin/bash

# Zero Headache Cron Job Script
# This script triggers the cron API endpoints

# Configuration
BASE_URL="https://yourdomain.com"  # Replace with your actual domain
CRON_SECRET="your-cron-secret-here"  # Replace with your CRON_SECRET

# Log file
LOG_FILE="/var/log/zeroheadache-cron.log"

# Function to call cron endpoint
call_cron() {
    local endpoint=$1
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')

    response=$(curl -s -w "\n%{http_code}" -X GET "${BASE_URL}${endpoint}" \
        -H "Authorization: Bearer ${CRON_SECRET}" \
        -H "Content-Type: application/json" \
        --max-time 300)

    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')

    echo "[$timestamp] $endpoint - HTTP $http_code" >> "$LOG_FILE"

    if [ "$http_code" != "200" ]; then
        echo "[$timestamp] ERROR: $body" >> "$LOG_FILE"
    fi
}

# Run based on argument
case "$1" in
    "email-automation")
        call_cron "/api/cron/email-automation"
        ;;
    "email-sequences")
        call_cron "/api/cron/email-sequences"
        ;;
    "abandoned-cart")
        call_cron "/api/cron/abandoned-cart"
        ;;
    "all")
        call_cron "/api/cron/email-automation"
        call_cron "/api/cron/email-sequences"
        call_cron "/api/cron/abandoned-cart"
        ;;
    *)
        echo "Usage: $0 {email-automation|email-sequences|abandoned-cart|all}"
        exit 1
        ;;
esac
```

### Step 2: Make Script Executable

```bash
chmod +x /opt/zeroheadache/run-crons.sh
```

### Step 3: Create Log File

```bash
sudo touch /var/log/zeroheadache-cron.log
sudo chmod 644 /var/log/zeroheadache-cron.log
```

### Step 4: Edit Crontab

Open the crontab editor:

```bash
crontab -e
```

Add the following cron entries:

```cron
# Zero Headache Cron Jobs
# ┌───────────── minute (0 - 59)
# │ ┌───────────── hour (0 - 23)
# │ │ ┌───────────── day of month (1 - 31)
# │ │ │ ┌───────────── month (1 - 12)
# │ │ │ │ ┌───────────── day of week (0 - 6) (Sunday to Saturday)
# │ │ │ │ │

# Email Automation (drip campaigns, workflows, scheduled sends) - Every 15 minutes
*/15 * * * * /opt/zeroheadache/run-crons.sh email-automation

# Email Sequences (welcome, post-purchase) - Every hour at minute 5
5 * * * * /opt/zeroheadache/run-crons.sh email-sequences

# Abandoned Cart Reminders - Every 30 minutes
*/30 * * * * /opt/zeroheadache/run-crons.sh abandoned-cart
```

Save and exit (Ctrl+X, then Y, then Enter in nano).

### Step 5: Verify Cron is Running

```bash
# Check if crontab is saved
crontab -l

# Check cron service status
sudo systemctl status cron

# If not running, start it
sudo systemctl start cron
sudo systemctl enable cron
```

## Alternative: Direct Curl Commands

If you prefer not to use a script, you can directly add curl commands to crontab:

```cron
# Email Automation - Every 15 minutes
*/15 * * * * curl -s -X GET "https://yourdomain.com/api/cron/email-automation" -H "Authorization: Bearer YOUR_CRON_SECRET" > /dev/null 2>&1

# Email Sequences - Every hour
5 * * * * curl -s -X GET "https://yourdomain.com/api/cron/email-sequences" -H "Authorization: Bearer YOUR_CRON_SECRET" > /dev/null 2>&1

# Abandoned Cart - Every 30 minutes
*/30 * * * * curl -s -X GET "https://yourdomain.com/api/cron/abandoned-cart" -H "Authorization: Bearer YOUR_CRON_SECRET" > /dev/null 2>&1
```

## Monitoring & Troubleshooting

### View Cron Logs

```bash
# View the custom log file
tail -f /var/log/zeroheadache-cron.log

# View system cron logs
sudo grep CRON /var/log/syslog
```

### Test Manually

```bash
# Test a specific cron job
/opt/zeroheadache/run-crons.sh email-automation

# Or test with curl directly
curl -X GET "https://yourdomain.com/api/cron/email-automation" \
  -H "Authorization: Bearer YOUR_CRON_SECRET" \
  -H "Content-Type: application/json"
```

### Common Issues

1. **Permission denied**: Ensure script is executable (`chmod +x`)
2. **Command not found**: Use full paths in crontab (e.g., `/usr/bin/curl`)
3. **Environment variables not loaded**: Cron runs in a minimal environment
4. **Timeout errors**: Increase `--max-time` in curl if jobs take long

## Log Rotation (Optional)

To prevent log files from growing too large:

```bash
sudo nano /etc/logrotate.d/zeroheadache
```

Add:

```
/var/log/zeroheadache-cron.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 644 root root
}
```

## Security Notes

1. **Never commit CRON_SECRET to version control**
2. **Use HTTPS** for all cron endpoint calls
3. **Restrict access** to the cron script file
4. **Monitor logs** for unauthorized access attempts
