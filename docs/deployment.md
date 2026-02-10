# Donkinus Deployment Guide

Step-by-step instructions for deploying Donkinus using Docker on a local Ubuntu server or a DigitalOcean droplet.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installing Docker on Ubuntu](#installing-docker-on-ubuntu)
3. [Deploying on a Local Ubuntu Server](#deploying-on-a-local-ubuntu-server)
4. [Deploying on DigitalOcean](#deploying-on-digitalocean)
5. [Configuration Reference](#configuration-reference)
6. [Managing the App](#managing-the-app)
7. [Setting Up HTTPS with Let's Encrypt](#setting-up-https-with-lets-encrypt)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

- A machine running **Ubuntu 22.04 or 24.04** (works on other Debian-based distros too)
- A user with `sudo` privileges
- At least **1 GB RAM** and **10 GB disk space**
- Git installed (`sudo apt install git`)

---

## Installing Docker on Ubuntu

These steps work on both a local Ubuntu server and a fresh DigitalOcean droplet.

### Step 1: Update your system

```bash
sudo apt update && sudo apt upgrade -y
```

### Step 2: Install required packages

```bash
sudo apt install -y ca-certificates curl gnupg
```

### Step 3: Add Docker's official GPG key

```bash
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
```

### Step 4: Add the Docker repository

```bash
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

### Step 5: Install Docker Engine and Docker Compose

```bash
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

### Step 6: Allow your user to run Docker without sudo

```bash
sudo usermod -aG docker $USER
```

**Log out and back in** (or run `newgrp docker`) for this to take effect.

### Step 7: Verify installation

```bash
docker --version
docker compose version
```

You should see something like:

```
Docker version 27.x.x, build ...
Docker Compose version v2.x.x
```

---

## Deploying on a Local Ubuntu Server

### Step 1: Clone the repository

```bash
cd ~
git clone https://github.com/davidyoh/donkinus.git
cd donkinus
```

### Step 2: Create the environment file

```bash
cp .env.docker.example .env
```

### Step 3: Edit the environment file

```bash
nano .env
```

At minimum, change these values:

```bash
# REQUIRED: Generate a secure secret
# Run this to generate one: openssl rand -base64 32
JWT_SECRET=paste-your-generated-secret-here

# REQUIRED: Set a strong database password
POSTGRES_PASSWORD=your-strong-db-password

# Set to your server's IP or hostname
CLIENT_URL=http://192.168.1.100
GOOGLE_CALLBACK_URL=http://192.168.1.100/auth/google/callback
```

Replace `192.168.1.100` with your actual server IP address. Find it with:

```bash
hostname -I | awk '{print $1}'
```

Save and exit (`Ctrl+X`, then `Y`, then `Enter` in nano).

### Step 4: Build and start the app

```bash
docker compose up -d --build
```

This will:
1. Pull the PostgreSQL 16 image
2. Build the server container (installs deps, compiles TypeScript, generates Prisma client)
3. Build the client container (builds React app, sets up nginx)
4. Start all three containers
5. Automatically run database migrations on first boot

First build takes 2-4 minutes. Subsequent starts are much faster.

### Step 5: Verify everything is running

```bash
docker compose ps
```

You should see three containers with status `Up`:

```
NAME                 STATUS                  PORTS
donkinus-client-1    Up                      0.0.0.0:80->80/tcp
donkinus-server-1    Up                      0.0.0.0:3001->3001/tcp
donkinus-postgres-1  Up (healthy)            0.0.0.0:5432->5432/tcp
```

Check the server health:

```bash
curl http://localhost/health
```

Should return:

```json
{"status":"ok","timestamp":"2026-02-10T..."}
```

### Step 6: Open in your browser

Navigate to `http://192.168.1.100` (your server's IP) and you should see the Donkinus login page.

---

## Deploying on DigitalOcean

### Step 1: Create a Droplet

1. Log in to [DigitalOcean](https://cloud.digitalocean.com)
2. Click **Create** > **Droplets**
3. Choose these settings:
   - **Region**: Choose the closest to your players
   - **Image**: **Ubuntu 24.04 (LTS)**
   - **Size**: **Basic > Regular > $6/mo** (1 GB RAM / 1 vCPU / 25 GB SSD) — sufficient for a small group
   - **Authentication**: **SSH keys** (recommended) or password
4. Click **Create Droplet**
5. Note the droplet's **public IP address** (e.g., `164.90.xxx.xxx`)

### Step 2: Connect to your droplet

```bash
ssh root@164.90.xxx.xxx
```

If using a password, enter it when prompted.

### Step 3: (Optional) Create a non-root user

```bash
adduser donkinus
usermod -aG sudo donkinus
su - donkinus
```

### Step 4: Install Docker

Follow the [Installing Docker on Ubuntu](#installing-docker-on-ubuntu) steps above. Here's the quick copy-paste version:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y ca-certificates curl gnupg git

sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

sudo usermod -aG docker $USER
newgrp docker
```

### Step 5: Set up the firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### Step 6: Clone and configure

```bash
cd ~
git clone https://github.com/davidyoh/donkinus.git
cd donkinus

cp .env.docker.example .env
nano .env
```

Set these values (replace `164.90.xxx.xxx` with your droplet's IP):

```bash
JWT_SECRET=$(openssl rand -base64 32)
POSTGRES_PASSWORD=$(openssl rand -base64 16)

CLIENT_URL=http://164.90.xxx.xxx
GOOGLE_CALLBACK_URL=http://164.90.xxx.xxx/auth/google/callback
```

Or generate and set them in one shot:

```bash
cat > .env << EOF
POSTGRES_USER=donkinus
POSTGRES_PASSWORD=$(openssl rand -base64 16)
POSTGRES_DB=donkinus

JWT_SECRET=$(openssl rand -base64 32)
JWT_EXPIRES_IN=7d

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=http://164.90.xxx.xxx/auth/google/callback

CLIENT_URL=http://164.90.xxx.xxx
APP_PORT=80

DEFAULT_TURN_TIMEOUT_MS=30000
MAX_PLAYERS_PER_TABLE=9
EOF
```

### Step 7: Build and start

```bash
docker compose up -d --build
```

### Step 8: Verify

```bash
docker compose ps
curl http://localhost/health
```

Open `http://164.90.xxx.xxx` in your browser. You're live!

---

## Configuration Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `POSTGRES_USER` | No | `donkinus` | Database username |
| `POSTGRES_PASSWORD` | **Yes** | - | Database password |
| `POSTGRES_DB` | No | `donkinus` | Database name |
| `JWT_SECRET` | **Yes** | - | Secret key for JWT tokens |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token expiry (e.g., `7d`, `24h`) |
| `GOOGLE_CLIENT_ID` | No | - | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | No | - | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | No | `http://localhost/auth/google/callback` | Google OAuth redirect URL |
| `CLIENT_URL` | No | `http://localhost` | Public URL of the app |
| `APP_PORT` | No | `80` | Port the app listens on |
| `DEFAULT_TURN_TIMEOUT_MS` | No | `30000` | Player turn timeout (ms) |
| `MAX_PLAYERS_PER_TABLE` | No | `9` | Max players per game |

---

## Managing the App

### View logs

```bash
# All services
docker compose logs -f

# Just the server
docker compose logs -f server

# Just the database
docker compose logs -f postgres
```

### Stop the app

```bash
docker compose down
```

### Stop and remove all data (database included)

```bash
docker compose down -v
```

### Restart after config changes

```bash
docker compose down
docker compose up -d
```

### Rebuild after code changes

```bash
git pull
docker compose up -d --build
```

### Access the database directly

```bash
docker compose exec postgres psql -U donkinus -d donkinus
```

### Check disk usage

```bash
docker system df
```

### Clean up unused Docker data

```bash
docker system prune -f
```

---

## Setting Up HTTPS with Let's Encrypt

For production, you should serve over HTTPS. The easiest way is to put a Caddy or Certbot reverse proxy in front of the app.

### Option A: Using Caddy (easiest)

1. Install Caddy:

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy
```

2. Change `APP_PORT` in `.env` to `8080` (so Caddy can use port 80/443):

```bash
APP_PORT=8080
```

3. Restart the app:

```bash
docker compose down && docker compose up -d
```

4. Configure Caddy (replace `poker.yourdomain.com` with your actual domain):

```bash
sudo tee /etc/caddy/Caddyfile << 'EOF'
poker.yourdomain.com {
    reverse_proxy localhost:8080
}
EOF
```

5. Restart Caddy:

```bash
sudo systemctl restart caddy
```

Caddy automatically obtains and renews SSL certificates. Update your `.env`:

```bash
CLIENT_URL=https://poker.yourdomain.com
GOOGLE_CALLBACK_URL=https://poker.yourdomain.com/auth/google/callback
```

Then restart the app:

```bash
docker compose down && docker compose up -d
```

### Option B: Using Certbot with nginx

If you prefer to handle SSL inside the existing nginx container, you can mount certificate volumes. This is more complex — Option A with Caddy is recommended for simplicity.

---

## Troubleshooting

### Container won't start

```bash
docker compose logs server
```

Common issues:
- **"Set JWT_SECRET in .env"** — You forgot to create the `.env` file or left `JWT_SECRET` empty
- **"Connection refused" to postgres** — The database isn't ready yet. Wait a few seconds and check `docker compose ps`

### Database connection errors

```bash
# Check if postgres is healthy
docker compose ps postgres

# Test the connection
docker compose exec postgres pg_isready -U donkinus
```

### "Bad Gateway" in the browser

The server container may still be starting. Check:

```bash
docker compose logs -f server
```

Wait for `Donkinus server running on port 3001` to appear.

### Port 80 already in use

Another service (like Apache) is using port 80. Either stop it:

```bash
sudo systemctl stop apache2
```

Or change `APP_PORT` in `.env` to another port (e.g., `8080`) and access via `http://your-ip:8080`.

### Rebuilding from scratch

```bash
docker compose down -v          # Stop and delete database
docker system prune -af         # Clean all images
docker compose up -d --build    # Rebuild everything
```

### Checking resource usage

```bash
docker stats
```

This shows real-time CPU, memory, and network usage for each container.
