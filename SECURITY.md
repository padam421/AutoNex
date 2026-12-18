# Security Policy

## Reporting a vulnerability

If you discover a security vulnerability in AutoNex, please report it responsibly:
open a private report via GitHub Security Advisories on this repository if available,
or contact the maintainer through [GitHub](https://github.com/padam421) /
[LinkedIn](https://www.linkedin.com/in/padam-kishore-031b8b377/) without publishing
exploit details publicly first. Please include steps to reproduce and the affected file/endpoint.

## Supported versions

| Version | Supported |
|---|---|
| 1.0.x (main) | ✅ |

## Known prototype limitations

- The dashboard login is a **demo screen** (accepts any ID/password) and backend auth is not
  yet implemented. Do not deploy this project publicly as-is or reuse its login for real users.
- AutoNex is an educational/hackathon prototype — not an official or safety-certified
  railway system.

## Security best practices for contributors

- Never commit `.env` files, API keys, JWT secrets, or `kavach_wifi_local.h`
  (the real train-hotspot Wi-Fi password). Rotate any credential that was ever committed.
- Use a long random `JWT_SECRET` and HTTPS in any real deployment.
- Keep dependencies updated; review `docker-compose.yml` defaults (e.g. Grafana/Kafka)
  before exposing any service beyond localhost.
- The live-hardware recorder is designed to listen on loopback — keep it that way.
