from flask import Flask, request, jsonify
import requests
import html
import os
import logging

app = Flask(__name__)

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID")

logging.basicConfig(level=logging.INFO)

def escape_html(text: str) -> str:
    if not text:
        return ""
    return html.escape(str(text), quote=True)


def build_helpdesk_message(payload: dict) -> str:
    action = payload.get("action", "").strip()

    action_titles = {
        "helpdesk_create": ("📩 Nouveau ticket", "Un nouveau ticket a été créé."),
        "helpdesk_closed": ("✅ Ticket fermé", "Un ticket a été fermé."),
        "helpdesk_answered_staff": ("💬 Réponse du staff", "Une réponse staff a été ajoutée."),
        "helpdesk_answered_customer": ("👤 Réponse du client", "Le client a répondu au ticket."),
    }

    title, description = action_titles.get(
        action,
        ("❔ Événement helpdesk", "Un événement helpdesk a été reçu."),
    )

    subject = payload.get("subject", "(pas de sujet)")
    customer = payload.get("customername") or payload.get("customer") or "Inconnu"
    email = payload.get("customeremail", "")
    department = payload.get("department", "Non défini")
    priority = payload.get("priority", "Non définie")
    ticket_id = payload.get("ticketid", "N/A")
    app_name = payload.get("appname", "CLIENTXCMS")
    app_url = payload.get("appurl", "").rstrip("/")

    ticket_url = (
        payload.get("_url")
        or payload.get("__url")
        or (f"{app_url}/admin/helpdesk/tickets/{ticket_id}" if app_url and ticket_id != "N/A" else "")
    )

    customer_url = payload.get("customer_url")
    body_message = payload.get("message", "")

    lines = []
    lines.append(f"<b>{escape_html(title)}</b>")
    lines.append(escape_html(description))
    lines.append("")

    lines.append(f"<b>Application :</b> {escape_html(app_name)}")
    lines.append(f"<b>Ticket #:</b> {escape_html(ticket_id)}")
    lines.append(f"<b>Sujet :</b> {escape_html(subject)}")
    lines.append(f"<b>Client :</b> {escape_html(customer)} {escape_html(email)}")
    lines.append(f"<b>Département :</b> {escape_html(department)}")
    lines.append(f"<b>Priorité :</b> {escape_html(priority)}")

    if body_message:
        lines.append("")
        lines.append("<b>Message :</b>")
        lines.append(escape_html(body_message))

    if ticket_url:
        lines.append("")
        lines.append(f'<a href="{escape_html(ticket_url)}">🔗 Voir le ticket</a>')

    if customer_url:
        lines.append(f'<a href="{escape_html(customer_url)}">👤 Voir le client</a>')

    return "\n".join(lines)


def build_service_upgraded_message(payload: dict) -> str:
    title = "⬆️ Service amélioré"
    description = "Un service a été amélioré (upgrade)."

    customer = payload.get("customername", "Inconnu")
    email = payload.get("customeremail", "")
    customer_url = payload.get("customer_url")

    old_product = payload.get("old_product", "Inconnu")
    new_product = payload.get("new_product", "Inconnu")
    service_name = payload.get("service_name", "Service")
    service_url = payload.get("service_url")
    invoice_url = payload.get("invoice_url") or payload.get("invoiceurl")

    lines = []
    lines.append(f"<b>{escape_html(title)}</b>")
    lines.append(escape_html(description))
    lines.append("")

    lines.append(f"<b>Client :</b> {escape_html(customer)} {escape_html(email)}")
    lines.append(f"<b>Service :</b> {escape_html(service_name)}")
    lines.append(f"<b>Ancienne offre :</b> {escape_html(old_product)}")
    lines.append(f"<b>Nouvelle offre :</b> {escape_html(new_product)}")

    if service_url:
        lines.append("")
        lines.append(f'<a href="{escape_html(service_url)}">🖥️ Voir le service</a>')

    if invoice_url:
        lines.append(f'<a href="{escape_html(invoice_url)}">🧾 Voir la facture</a>')

    if customer_url:
        lines.append(f'<a href="{escape_html(customer_url)}">👤 Voir le client</a>')

    return "\n".join(lines)


def build_service_renewed_message(payload: dict) -> str:
    title = "🔁 Service renouvelé"
    description = "Un service a été renouvelé."

    customer = payload.get("customername", "Inconnu")
    email = payload.get("customeremail", "")
    customer_url = payload.get("customer_url")

    service_name = payload.get("servicename") or payload.get("service_name") or "Service"
    service_id = payload.get("serviceid", "N/A")
    service_url = payload.get("service_url") or payload.get("__url")

    expires_at = payload.get("expiresat", "Inconnu")
    last_expires_at = payload.get("last_expires_at", "Inconnu")

    price = payload.get("price", "")
    currency = payload.get("currency", "")

    invoice_url = payload.get("invoiceurl") or payload.get("invoice_url")

    lines = []
    lines.append(f"<b>{escape_html(title)}</b>")
    lines.append(escape_html(description))
    lines.append("")

    lines.append(f"<b>Client :</b> {escape_html(customer)} {escape_html(email)}")
    lines.append(f"<b>Service :</b> {escape_html(service_name)} (ID: {escape_html(service_id)})")
    lines.append(f"<b>Expiration précédente :</b> {escape_html(last_expires_at)}")
    lines.append(f"<b>Nouvelle expiration :</b> {escape_html(expires_at)}")

    if price:
        price_display = price
        if currency and currency not in price:
            price_display = f"{price} {currency}"
        lines.append(f"<b>Montant :</b> {escape_html(price_display)}")

    if service_url:
        lines.append("")
        lines.append(f'<a href="{escape_html(service_url)}">🖥️ Voir le service</a>')

    if invoice_url:
        lines.append(f'<a href="{escape_html(invoice_url)}">🧾 Voir la facture</a>')

    if customer_url:
        lines.append(f'<a href="{escape_html(customer_url)}">👤 Voir le client</a>')

    return "\n".join(lines)


def build_checkout_completed_message(payload: dict) -> str:
    title = "💳 Commande payée"
    description = "Une commande vient d'être payée."

    customer = payload.get("customername", "Inconnu")
    email = payload.get("customeremail", "")
    customer_url = payload.get("customer_url")

    basket_id = payload.get("basketid", "N/A")
    total = payload.get("total", "0.00")
    currency = payload.get("currency", "")
    gateway = payload.get("gatewayname", "Inconnu")
    product_names = payload.get("productnames", "")

    invoice_url = payload.get("invoiceurl") or payload.get("invoice_url") or payload.get("_url")

    lines = []
    lines.append(f"<b>{escape_html(title)}</b>")
    lines.append(escape_html(description))
    lines.append("")

    lines.append(f"<b>Client :</b> {escape_html(customer)} {escape_html(email)}")
    lines.append(f"<b>Panier :</b> {escape_html(basket_id)}")

    total_display = total
    if currency and currency not in total:
        total_display = f"{total} {currency}"
    lines.append(f"<b>Total :</b> {escape_html(total_display)}")

    lines.append(f"<b>Gateway :</b> {escape_html(gateway)}")

    if product_names:
        lines.append(f"<b>Produits :</b> {escape_html(product_names)}")

    if invoice_url:
        lines.append("")
        lines.append(f'<a href="{escape_html(invoice_url)}">🧾 Voir la facture</a>')

    if customer_url:
        lines.append(f'<a href="{escape_html(customer_url)}">👤 Voir le client</a>')

    return "\n".join(lines)


def build_message(payload: dict) -> str:
    action = (payload.get("action") or "").strip()
    if action.startswith("helpdesk_"):
        return build_helpdesk_message(payload)
    if action == "service_upgraded":
        return build_service_upgraded_message(payload)
    if action == "service_renewed":
        return build_service_renewed_message(payload)
    if action == "checkout_completed":
        return build_checkout_completed_message(payload)
    lines = [
        "<b>ℹ️ Événement reçu</b>",
        escape_html(f"Action: {action or 'non spécifiée'}"),
        "",
        escape_html(str(payload)),
    ]
    return "\n".join(lines)


@app.route("/webhook", methods=["POST"])
def webhook():
    json_data = request.get_json(silent=True)

    if not json_data:
        return jsonify({"status": "error", "error": "JSON invalide ou manquant"}), 400

    payload = json_data.get("payload", json_data)
    if not isinstance(payload, dict):
        return jsonify({"status": "error", "error": "Format de payload invalide"}), 400

    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_CHAT_ID:
        return (
            jsonify(
                {
                    "status": "error",
                    "error": "TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID non configurés",
                }
            ),
            500,
        )

    message = build_message(payload)

    try:
        resp = requests.post(
            f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage",
            json={
                "chat_id": TELEGRAM_CHAT_ID,
                "text": message,
                "parse_mode": "HTML",
                "disable_web_page_preview": True,
            },
            timeout=10,
        )
        resp.raise_for_status()
    except Exception as e:
        logging.exception("Erreur lors de l'envoi à Telegram")
        return jsonify({"status": "error", "error": str(e)}), 502

    return jsonify({"status": "ok"})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "up"})


if __name__ == "__main__":
    host = os.getenv("FLASK_HOST", "0.0.0.0")
    port = int(os.getenv("FLASK_PORT", "8001"))
    app.run(host=host, port=port)
