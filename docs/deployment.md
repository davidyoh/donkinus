# Donkinus Deployment Guide

Step-by-step instructions for deploying Donkinus using Docker on macOS, a local Ubuntu server, or a DigitalOcean droplet.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installing Docker on macOS](#installing-docker-on-macos)
3. [Deploying on macOS](#deploying-on-macos)
4. [Installing Docker on Ubuntu](#installing-docker-on-ubuntu)
5. [Deploying on a Local Ubuntu Server](#deploying-on-a-local-ubuntu-server)
6. [Deploying on DigitalOcean](#deploying-on-digitalocean)
7. [Configuration Reference](#configuration-reference)
8. [Managing the App](#managing-the-app)
9. [Setting Up HTTPS with Let's Encrypt](#setting-up-https-with-lets-encrypt)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

- **macOS**: macOS 13 (Ventura) or later, Apple Silicon or Intel
- **Ubuntu**: 22.04 or 24.04 (works on other Debian-based distros too), a user with `sudo` privileges
- At least **1 GB RAM** and **10 GB disk space**
- Git installed (`sudo apt install git` on Ubuntu, or `xcode-select --install` on macOS)

---

## Installing Docker on macOS

### Option A: Docker Desktop (recommended for development)

Docker Desktop is the easiest way to get Docker running on macOS. It includes Docker Engine, Docker Compose, and a GUI for managing containers.

#### Step 1: Download Docker Desktop

Go to [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop/) and download the installer for your Mac:

- **Apple Silicon** (M1/M2/M3/M4): Download the "Apple Silicon" `.dmg`
- **Intel**: Download the "Intel Chip" `.dmg`

Not sure which you have? Click the Apple menu > **About This Mac**. If it says "Apple M1" (or M2/M3/M4), use Apple Silicon. If it says "Intel", use Intel.

#### Step 2: Install

1. Open the downloaded `.dmg` file
2. Drag **Docker.app** into the **Applications** folder
3. Open **Docker** from Applications (or Spotlight: `Cmd+Space`, type "Docker")
4. Accept the license agreement
5. Docker will ask for your password to install its networking components — enter it
6. Wait for Docker to finish starting (the whale icon in the menu bar will stop animating)

#### Step 3: Verify installation

Open Terminal (`Cmd+Space`, type "Terminal") and run:

```bash
docker --version
docker compose version
```

You should see:

```
Docker version 27.x.x, build ...
Docker Compose version v2.x.x
```

### Option B: Using Homebrew

If you prefer the command line:

```bash
# Install Homebrew if you don't have it
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Docker Desktop via Homebrew
brew install --cask docker
```

Then open Docker from Applications to complete setup.

### Option C: Colima (lightweight, no Docker Desktop)

If you want Docker without Docker Desktop (avoids the Docker Desktop license for larger organizations):

```bash
brew install docker docker-compose colima

# Start Colima (Docker runtime)
colima start

# Verify
docker --version
docker compose version
```

> **Note**: With Colima, you need to run `colima start` after each reboot, or set it to start automatically:
> ```bash
> brew services start colima
> ```

---

## Deploying on macOS

This is ideal for local development or hosting a game for friends on your local network.

### Step 1: Install Git (if needed)

```bash
# This installs Git along with other command line tools
xcode-select --install
```

If Git is already installed, this will tell you.

### Step 2: Clone the repository

```bash
cd ~
git clone https://github.com/davidyoh/donkinus.git
cd donkinus
```

### Step 3: Create the environment file

```bash
cp .env.docker.example .env
```

### Step 4: Edit the environment file

```bash
nano .env
```

Or open it in any text editor (VS Code, TextEdit, etc.):

```bash
open -a TextEdit .env
```

Set these values:

```bash
# REQUIRED: Generate a secure secret
JWT_SECRET=$(openssl rand -base64 32)

# REQUIRED: Set a database password
POSTGRES_PASSWORD=my-local-db-password

# For local use, localhost is fine
CLIENT_URL=http://localhost
GOOGLE_CALLBACK_URL=http://localhost/auth/google/callback
```

If you want friends on your local network to connect, use your Mac's local IP instead of `localhost`. Find it with:

```bash
ipconfig getifaddr en0
```

This returns something like `192.168.1.42`. Then set:

```bash
CLIENT_URL=http://192.168.1.42
GOOGLE_CALLBACK_URL=http://192.168.1.42/auth/google/callback
```

### Step 5: Build and start

```bash
docker compose up -d --build
```

First build takes 2-4 minutes. You'll see Docker pulling images and building containers.

### Step 6: Verify

```bash
docker compose ps
```

You should see three containers running:

```
NAME                 STATUS                  PORTS
donkinus-client-1    Up                      0.0.0.0:80->80/tcp
donkinus-server-1    Up                      0.0.0.0:3001->3001/tcp
donkinus-postgres-1  Up (healthy)            0.0.0.0:5432->5432/tcp
```

Test the health endpoint:

```bash
curl http://localhost/health
```

### Step 7: Play

Open your browser to [http://localhost](http://localhost) and you should see the Donkinus login page.

Friends on the same network can join at `http://192.168.1.42` (your local IP).

### macOS-specific notes

- **Port 80 conflict**: If you already have something on port 80 (like a local Apache from macOS's built-in web sharing), change `APP_PORT` in `.env` to something else like `8080`, then access the app at `http://localhost:8080`.

- **Docker Desktop resource limits**: By default Docker Desktop allocates 2 GB of RAM. This is plenty for Donkinus. You can adjust it in Docker Desktop > Settings > Resources if needed.

- **Stopping Docker**: When you're done, either run `docker compose down` to stop the app, or quit Docker Desktop entirely from the menu bar icon. Docker containers don't run when Docker Desktop is stopped.

- **Starting again later**: Open Docker Desktop (if it's not running), then:
  ```bash
  cd ~/donkinus
  docker compose up -d
  ```
  No need to `--build` again unless the code changed.

- **macOS firewall**: If friends on your network can't connect, check System Settings > Network > Firewall and make sure Docker is allowed, or temporarily disable the firewall for testing.

### Running without Docker (local development on macOS)

If you prefer running the server and client directly (useful for development), you'll need Node.js, npm, and PostgreSQL installed locally.

#### Install Homebrew

Homebrew is the macOS package manager. If you don't have it:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

After installation, follow the instructions it prints to add Homebrew to your `PATH`. On Apple Silicon Macs this is usually:

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

Verify:

```bash
brew --version
```

#### Install Node.js and npm

**Option A: Using Homebrew (simplest)**

```bash
brew install node
```

This installs the latest Node.js and npm together. Verify:

```bash
node --version   # should be v22.x or later
npm --version    # should be v10.x or later
```

**Option B: Using nvm (recommended for development)**

[nvm](https://github.com/nvm-sh/nvm) lets you switch between Node.js versions easily:

```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash

# Restart your terminal, or run:
source ~/.zshrc

# Install and use Node.js 22
nvm install 22
nvm use 22
nvm alias default 22
```

Verify:

```bash
node --version   # v22.x.x
npm --version    # 10.x.x
```

**Option C: Download directly**

Go to [nodejs.org](https://nodejs.org/) and download the macOS installer (`.pkg`). Run it and follow the prompts. This installs both Node.js and npm.

#### Install PostgreSQL

**Option A: Using Homebrew (recommended)**

```bash
brew install postgresql@16
```

Start PostgreSQL and set it to run on boot:

```bash
brew services start postgresql@16
```

Verify it's running:

```bash
pg_isready
```

Should print:

```
/tmp:5432 - accepting connections
```

Create the database and user for Donkinus:

```bash
# Connect to the default postgres database
psql postgres

# Inside the psql prompt, run:
CREATE USER donkinus WITH PASSWORD 'your-password-here';
CREATE DATABASE donkinus OWNER donkinus;
\q
```

**Option B: Postgres.app (GUI)**

[Postgres.app](https://postgresapp.com/) is a simple macOS app that bundles PostgreSQL:

1. Download from [postgresapp.com](https://postgresapp.com/)
2. Drag to Applications and open it
3. Click **Initialize** to create a default server
4. Click **Start** to run it

Add the command line tools to your `PATH`:

```bash
echo 'export PATH="/Applications/Postgres.app/Contents/Versions/latest/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

Then create the database:

```bash
psql postgres
CREATE USER donkinus WITH PASSWORD 'your-password-here';
CREATE DATABASE donkinus OWNER donkinus;
\q
```

#### Verify your local setup

```bash
node --version       # v22.x.x
npm --version        # 10.x.x
pg_isready           # accepting connections
psql -U donkinus -d donkinus -c "SELECT 1;"   # should return 1
```

#### Run the app locally (without Docker)

```bash
cd ~/donkinus

# Install all dependencies
npm install

# Create the server .env file
cp server/.env.example server/.env
```

Edit `server/.env` and set your database connection string:

```bash
DATABASE_URL="postgresql://donkinus:your-password-here@localhost:5432/donkinus?schema=public"
JWT_SECRET=any-dev-secret-here
```

Push the database schema:

```bash
cd server
npx prisma db push
cd ..
```

Start both servers:

```bash
npm run dev
```

This runs:
- Backend at `http://localhost:3001`
- Frontend at `http://localhost:5173` (with API proxy to the backend)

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

### macOS: "Cannot connect to the Docker daemon"

Docker Desktop isn't running. Open it from Applications or Spotlight, wait for the whale icon to appear in the menu bar, then try again.

If using Colima instead of Docker Desktop:

```bash
colima start
```

### macOS: "Port 5432 already in use"

You have a local PostgreSQL running (possibly from Homebrew). Either stop it:

```bash
brew services stop postgresql
```

Or change the exposed Postgres port in `docker-compose.yml` (the internal port stays the same — only the host mapping changes):

```yaml
    ports:
      - "5433:5432"   # access on 5433 instead
```

### macOS: Slow build on Apple Silicon

If builds are slow, make sure you're running Docker Desktop natively (not under Rosetta). Check Docker Desktop > Settings > General and ensure **"Use Rosetta for x86_64/amd64 emulation"** is unchecked unless you specifically need x86 images.
