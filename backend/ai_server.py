"""Local AI endpoint for Lead Analysis. The OpenAI key stays in .env and never goes to the browser."""

from __future__ import annotations

import json
import os
import re
import ssl
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
ENV_PATH = ROOT / ".env"
# Locally the server stays on 127.0.0.1:4310. A host such as Render sets PORT and needs all interfaces.
PORT = int(os.environ.get("PORT", "4310"))
HOST = "0.0.0.0" if "PORT" in os.environ else "127.0.0.1"
OPENAI_URL = "https://api.openai.com/v1/chat/completions"
DEFAULT_MODEL = "gpt-5.1"
SYSTEM_CA_FILE = Path("/etc/ssl/cert.pem")
# Pages that may call this server from the browser. AI_ALLOWED_ORIGINS in .env replaces the list.
DEFAULT_ORIGINS = "https://potineedijaswanth.github.io,http://localhost:4200"
EMAIL_RE = re.compile(r"[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}", re.I)
PHONE_RE = re.compile(r"\+?\d[\d\s().-]{7,}\d")
FORBIDDEN_KEYS = {"name", "email", "phone", "company", "owner", "firstname", "lastname"}

SUMMARY_MAX_WORDS = 120

SYSTEM = """You write three sections for a sales rep preparing for first contact.
Use only the JSON facts in the user message. Do not invent names, companies, emails, phone numbers, missing values, intent, authority, or business impact. Restate the supplied facts.
summary is one object {text, source}, not a list of fields.
text is one precise summary of the lead as a whole, using fit, status, and the latest activity when those facts are present.
Do not list fields one by one. Do not write "Status is", "Industry is", "Rating is", or "Source is".
text must be 120 words or fewer. 120 words is a hard rule. Count words, not characters. Do not pad the summary to reach 120 words.
source is exactly one of: Lead fields, Fit, Activity, Completeness.
Risks must come from those facts. Use tone "warn" or "info".
next_best_action.action must be exactly one of:
Book a discovery call, Make first contact, Re-engage the lead, Confirm missing profile fields.
The reason must cite a fact from the input.
Return JSON only with keys summary, risks, and next_best_action.
risks is a list of {title, detail, tone}. next_best_action is {action, reason}."""


def load_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        key, value = stripped.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def tls_context() -> ssl.SSLContext:
    """Verify TLS. python.org builds on macOS ship without CA certificates, so use the system file."""
    context = ssl.create_default_context()
    if ssl.get_default_verify_paths().cafile is None and SYSTEM_CA_FILE.exists():
        context.load_verify_locations(cafile=str(SYSTEM_CA_FILE))
    return context


def scrub(value: str) -> str:
    text = EMAIL_RE.sub("", value or "")
    text = PHONE_RE.sub("", text)
    return re.sub(r"\s+", " ", text).strip()


def clean_brief(payload: dict) -> dict:
    cleaned = {}
    for key, value in payload.items():
        if key.lower() in FORBIDDEN_KEYS:
            continue
        cleaned[key] = clean_value(value)
    return cleaned


def clean_value(value):
    if isinstance(value, str):
        return scrub(value)
    if isinstance(value, list):
        return [clean_value(item) for item in value]
    if isinstance(value, dict):
        return clean_brief(value)
    return value


class Handler(BaseHTTPRequestHandler):
    # Hosted: values come from environment variables. Local: from .env. Environment wins.
    env = {**load_env(ENV_PATH), **{k: v for k, v in os.environ.items() if k.startswith(("OPENAI_", "AI_"))}}
    tls = tls_context()
    origins = {
        origin.strip().rstrip("/")
        for origin in (env.get("AI_ALLOWED_ORIGINS") or DEFAULT_ORIGINS).split(",")
        if origin.strip()
    }

    def do_OPTIONS(self) -> None:
        if self.path != "/api/analysis/ai" or not self._allowed_origin():
            self._send(403, {"error": "Origin not allowed"})
            return
        self.send_response(204)
        self._cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _allowed_origin(self) -> str:
        origin = self.headers.get("Origin", "")
        return origin if origin in self.origins else ""

    def _cors_headers(self) -> None:
        origin = self._allowed_origin()
        if not origin:
            return
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        # Chrome asks before an https page may reach a server on this computer.
        self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Vary", "Origin")

    def do_GET(self) -> None:
        if self.path != "/health":
            self._send(404, {"error": "Not found"})
            return
        self._send(200, {"ok": True})

    def do_POST(self) -> None:
        if self.path != "/api/analysis/ai":
            self._send(404, {"error": "Not found"})
            return
        key = self.env.get("OPENAI_API_KEY", "")
        model = self.env.get("OPENAI_MODEL", DEFAULT_MODEL) or DEFAULT_MODEL
        if not key:
            self._send(503, {"error": "AI is not configured"})
            return
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 100_000:
            self._send(400, {"error": "Invalid request"})
            return
        try:
            incoming = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._send(400, {"error": "Invalid request"})
            return
        if not isinstance(incoming, dict):
            self._send(400, {"error": "Invalid request"})
            return
        brief = clean_brief(incoming)
        body = {
            "model": model,
            "messages": [
                {"role": "system", "content": SYSTEM},
                {"role": "user", "content": json.dumps(brief)},
            ],
            "response_format": {"type": "json_object"},
            "max_completion_tokens": 800,
        }
        request = Request(
            OPENAI_URL,
            data=json.dumps(body).encode("utf-8"),
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urlopen(request, timeout=45, context=self.tls) as response:
                raw = json.loads(response.read().decode("utf-8"))
        except (HTTPError, URLError, TimeoutError, json.JSONDecodeError):
            self._send(502, {"error": "AI summary could not be generated."})
            return
        content = message_text(raw)
        try:
            parsed = json.loads(strip_fence(content))
        except json.JSONDecodeError:
            self._send(502, {"error": "AI summary could not be generated."})
            return
        if not isinstance(parsed, dict):
            self._send(502, {"error": "AI summary could not be generated."})
            return
        parsed["model"] = model
        cleaned = clean_brief(parsed)
        cleaned["summary"] = normalize_summary(cleaned.get("summary"))
        cleaned["model"] = model
        self._send(200, cleaned)

    def log_message(self, fmt: str, *args) -> None:
        print(f"[ai] {self.command} {self.path} {args[1] if len(args) > 1 else ''}")

    def _send(self, status: int, payload: dict) -> None:
        encoded = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self._cors_headers()
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)


def message_text(payload: dict) -> str:
    choices = payload.get("choices") or []
    if not choices:
        return ""
    content = (choices[0].get("message") or {}).get("content", "")
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for part in content:
            if isinstance(part, dict) and part.get("type") == "text":
                parts.append(str(part.get("text", "")))
        return "".join(parts)
    return ""


def cap_words(value: str, limit: int = SUMMARY_MAX_WORDS) -> str:
    words = [word for word in re.sub(r"\s+", " ", value or "").strip().split(" ") if word]
    if len(words) <= limit:
        return " ".join(words)
    return " ".join(words[:limit]).rstrip(".,;:")


def normalize_summary(summary) -> dict[str, str]:
    text = ""
    source = ""
    if isinstance(summary, dict):
        text = str(summary.get("text") or "")
        source = str(summary.get("source") or "")
    elif isinstance(summary, str):
        text = summary
    return {"text": cap_words(scrub(text)), "source": scrub(source)}


def strip_fence(content: str) -> str:
    text = content.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?", "", text).strip()
        text = re.sub(r"```$", "", text).strip()
    return text


def main() -> None:
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"[ai] listening on http://{HOST}:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()
