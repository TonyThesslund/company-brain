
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

All other paths return HTTP 404.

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
```

## Updating configuration

After editing the configuration:

```bash
nginx -t
systemctl reload nginx
```

## Public API address

http://vamk.net:33028

API health:

http://vamk.net:33028/api/health

API documentation:

http://vamk.net:33028/api/docs
