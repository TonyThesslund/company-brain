
# Nginx Reverse Proxy – LXC 1

## Server information

- OS: Debian GNU/Linux 13
- Hostname: harri-lamp-28
- Internal IP: 10.0.3.128
- Nginx port: 80
- Public URL: http://vamk.net:33028

## Backend API

- Server: LXC 2
- Internal IP: 10.0.3.129
- Port: 8000

## Installation

```bash
apt update
apt install nginx -y
systemctl enable --now nginx
```

## Configuration

Configuration file:

/etc/nginx/sites-available/company-brain

Repository configuration:

deploy/nginx/company-brain.conf

The configuration forwards requests beginning
with /api/ to:

http://10.0.3.129:8000

The original request path is preserved.

All other paths serve the client's web build from
/var/www/company-brain. Paths that aren't files get
index.html, so links like /laptops/LT-1042 work when
opened directly or refreshed.

## Web client

The deploy workflow (.github/workflows/deploy.yml) builds
the client in GitHub Actions on every deploy and copies it
to LXC 1. LXC 1 doesn't need Node.

- Each build goes into its own directory:
  /var/www/company-brain-releases/<commit>
- /var/www/company-brain is a symlink to the live build.
  The workflow only switches it once the build is fully copied.
- After switching, it checks /, /laptops/LT-1042 and
  /api/health. If a check fails, it switches back to the
  previous build and the workflow fails.
- The 3 newest builds are kept.

/var/www/company-brain must be a symlink or not exist.
If it's a real directory, remove it before the first deploy.

To roll back by hand, point the symlink at an older build:

```bash
ls -1t /var/www/company-brain-releases
ln -sfn /var/www/company-brain-releases/<commit> /var/www/company-brain
```

## Enable configuration

```bash
ln -s /etc/nginx/sites-available/company-brain \
  /etc/nginx/sites-enabled/company-brain

rm -f /etc/nginx/sites-enabled/default
```

## Validate and reload

```bash
nginx -t
systemctl reload nginx
```

## Testing

```bash
curl -i http://127.0.0.1/api/health
curl -I http://127.0.0.1/api/docs
curl -i http://127.0.0.1/
curl -i http://127.0.0.1/laptops/LT-1042
```

Both / and /laptops/LT-1042 should return the client's
index.html (it contains `<div id="root">`).

## Updating configuration

After editing the configuration:

```bash
nginx -t
systemctl reload nginx
```

## Public addresses

Web client:

http://vamk.net:33028

API health:

http://vamk.net:33028/api/health

API documentation:

http://vamk.net:33028/api/docs
