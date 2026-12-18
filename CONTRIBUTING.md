# Contributing to AutoNex (Project KAVACH)

Thanks for your interest! AutoNex is a Smart India Hackathon prototype combining a railway
delay-management dashboard, Python ML/streaming services, 3D simulators and ESP32 hardware.

## Getting started

1. Fork the repository and clone your fork.
2. Create a feature branch: `git checkout -b feature/short-description`
3. Run the app locally (see the README): `npm install`, then `node backend/src/app.js`
   and open <http://localhost:5000/pages/dashboard.html>.
4. Make your change, then run the simulator checks:
   `node --test frontend/tests/rail-simulator.test.cjs frontend/tests/rail-corridor.test.cjs`
5. Commit, push, and open a Pull Request describing what changed and how you tested it.

## Guidelines

- Open an issue first for large features or architecture changes.
- Keep changes focused; don't commit generated output, `node_modules/`, datasets or decks
  unless the change is specifically about them.
- **Never commit secrets:** no `.env` files, API keys, JWT secrets, or the hardware
  `kavach_wifi_local.h` Wi-Fi password. Use `.env.example` placeholders only.
- Frontend: 2-space indentation, ES6+ JavaScript, meaningful names, comment complex logic.
- Python: keep services runnable with their own `requirements.txt`; note new env vars in
  `.env.example` and the README table.
- Hardware: document wiring/flashing steps in the sketch folder (Hinglish guides welcome),
  and keep real hotspot credentials in the git-ignored local header.
- Be honest in docs/UI copy: this is a prototype — don't claim official/safety certification
  or live operational data that isn't actually wired up.

## Commit messages

- Present tense, imperative mood ("Add cascade-delay chart", not "Added chart").
- Keep the first line under 72 characters; explain the "why" in the body if needed.
