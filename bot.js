// index.js
require("dotenv").config();
const express = require("express");
const axios = require("axios");

const app = express();

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

app.use(express.json());

function escapeHtml(text) {
  if (text === null || text === undefined) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}


function buildHelpdeskMessage(payload) {
  const action = (payload.action || "").trim();

  const actionTitles = {
    helpdesk_create: ["📩 Nouveau ticket", "Un nouveau ticket a été créé."],
    helpdesk_closed: ["✅ Ticket fermé", "Un ticket a été fermé."],
    helpdesk_answered_staff: [
      "💬 Réponse du staff",
      "Une réponse staff a été ajoutée.",
    ],
    helpdesk_answered_customer: [
      "👤 Réponse du client",
      "Le client a répondu au ticket.",
    ],
  };

  const [title, description] =
    actionTitles[action] || ["❔ Événement helpdesk", "Un événement helpdesk a été reçu."];

  const subject = payload.subject || "(pas de sujet)";
  const customer =
    payload.customername || payload.customer || "Inconnu";
  const email = payload.customeremail || "";
  const department = payload.department || "Non défini";
  const priority = payload.priority || "Non définie";
  const ticketId = payload.ticketid || "N/A";
  const appName = payload.appname || "CLIENTXCMS";
  const appUrl = (payload.appurl || "").replace(/\/+$/, "");

  const ticketUrl =
    payload._url ||
    payload.__url ||
    (appUrl && ticketId !== "N/A"
      ? `${appUrl}/admin/helpdesk/tickets/${ticketId}`
      : "");

  const customerUrl = payload.customer_url;
  const bodyMessage = payload.message || "";

  const lines = [];

  lines.push(`<b>${escapeHtml(title)}</b>`);
  lines.push(escapeHtml(description));
  lines.push("");

  lines.push(`<b>Application :</b> ${escapeHtml(appName)}`);
  lines.push(`<b>Ticket #:</b> ${escapeHtml(ticketId)}`);
  lines.push(`<b>Sujet :</b> ${escapeHtml(subject)}`);
  lines.push(
    `<b>Client :</b> ${escapeHtml(customer)} ${escapeHtml(email)}`
  );
  lines.push(`<b>Département :</b> ${escapeHtml(department)}`);
  lines.push(`<b>Priorité :</b> ${escapeHtml(priority)}`);

  if (bodyMessage) {
    lines.push("");
    lines.push("<b>Message :</b>");
    lines.push(escapeHtml(bodyMessage));
  }

  if (ticketUrl) {
    lines.push("");
    lines.push(
      `<a href="${escapeHtml(ticketUrl)}">🔗 Voir le ticket</a>`
    );
  }

  if (customerUrl) {
    lines.push(
      `<a href="${escapeHtml(customerUrl)}">👤 Voir le client</a>`
    );
  }

  return lines.join("\n");
}

function buildServiceUpgradedMessage(payload) {
  const title = "⬆️ Service amélioré";
  const description = "Un service a été amélioré (upgrade).";

  const customer = payload.customername || "Inconnu";
  const email = payload.customeremail || "";
  const customerUrl = payload.customer_url;

  const oldProduct = payload.old_product || "Inconnu";
  const newProduct = payload.new_product || "Inconnu";
  const serviceName = payload.service_name || "Service";
  const serviceUrl = payload.service_url;
  const invoiceUrl = payload.invoice_url || payload.invoiceurl;

  const lines = [];

  lines.push(`<b>${escapeHtml(title)}</b>`);
  lines.push(escapeHtml(description));
  lines.push("");

  lines.push(
    `<b>Client :</b> ${escapeHtml(customer)} ${escapeHtml(email)}`
  );
  lines.push(`<b>Service :</b> ${escapeHtml(serviceName)}`);
  lines.push(`<b>Ancienne offre :</b> ${escapeHtml(oldProduct)}`);
  lines.push(`<b>Nouvelle offre :</b> ${escapeHtml(newProduct)}`);

  if (serviceUrl) {
    lines.push("");
    lines.push(
      `<a href="${escapeHtml(serviceUrl)}">🖥️ Voir le service</a>`
    );
  }

  if (invoiceUrl) {
    lines.push(
      `<a href="${escapeHtml(invoiceUrl)}">🧾 Voir la facture</a>`
    );
  }

  if (customerUrl) {
    lines.push(
      `<a href="${escapeHtml(customerUrl)}">👤 Voir le client</a>`
    );
  }

  return lines.join("\n");
}

function buildServiceRenewedMessage(payload) {
  const title = "🔁 Service renouvelé";
  const description = "Un service a été renouvelé.";

  const customer = payload.customername || "Inconnu";
  const email = payload.customeremail || "";
  const customerUrl = payload.customer_url;

  const serviceName =
    payload.servicename || payload.service_name || "Service";
  const serviceId = payload.serviceid || "N/A";
  const serviceUrl = payload.service_url || payload.__url;

  const expiresAt = payload.expiresat || "Inconnu";
  const lastExpiresAt = payload.last_expires_at || "Inconnu";

  const price = payload.price || "";
  const currency = payload.currency || "";

  const invoiceUrl = payload.invoiceurl || payload.invoice_url;

  const lines = [];

  lines.push(`<b>${escapeHtml(title)}</b>`);
  lines.push(escapeHtml(description));
  lines.push("");

  lines.push(
    `<b>Client :</b> ${escapeHtml(customer)} ${escapeHtml(email)}`
  );
  lines.push(
    `<b>Service :</b> ${escapeHtml(serviceName)} (ID: ${escapeHtml(
      serviceId
    )})`
  );
  lines.push(
    `<b>Expiration précédente :</b> ${escapeHtml(lastExpiresAt)}`
  );
  lines.push(
    `<b>Nouvelle expiration :</b> ${escapeHtml(expiresAt)}`
  );

  if (price) {
    let priceDisplay = price;
    if (currency && !price.includes(currency)) {
      priceDisplay = `${price} ${currency}`;
    }
    lines.push(`<b>Montant :</b> ${escapeHtml(priceDisplay)}`);
  }

  if (serviceUrl) {
    lines.push("");
    lines.push(
      `<a href="${escapeHtml(serviceUrl)}">🖥️ Voir le service</a>`
    );
  }

  if (invoiceUrl) {
    lines.push(
      `<a href="${escapeHtml(invoiceUrl)}">🧾 Voir la facture</a>`
    );
  }

  if (customerUrl) {
    lines.push(
      `<a href="${escapeHtml(customerUrl)}">👤 Voir le client</a>`
    );
  }

  return lines.join("\n");
}

function buildCheckoutCompletedMessage(payload) {
  const title = "💳 Commande payée";
  const description = "Une commande vient d'être payée.";

  const customer = payload.customername || "Inconnu";
  const email = payload.customeremail || "";
  const customerUrl = payload.customer_url;

  const basketId = payload.basketid || "N/A";
  const total = payload.total || "0.00";
  const currency = payload.currency || "";
  const gateway = payload.gatewayname || "Inconnu";
  const productNames = payload.productnames || "";

  const invoiceUrl =
    payload.invoiceurl || payload.invoice_url || payload._url;

  const lines = [];

  lines.push(`<b>${escapeHtml(title)}</b>`);
  lines.push(escapeHtml(description));
  lines.push("");

  lines.push(
    `<b>Client :</b> ${escapeHtml(customer)} ${escapeHtml(email)}`
  );
  lines.push(`<b>Panier :</b> ${escapeHtml(basketId)}`);

  let totalDisplay = total;
  if (currency && !total.includes(currency)) {
    totalDisplay = `${total} ${currency}`;
  }
  lines.push(`<b>Total :</b> ${escapeHtml(totalDisplay)}`);

  lines.push(`<b>Gateway :</b> ${escapeHtml(gateway)}`);

  if (productNames) {
    lines.push(`<b>Produits :</b> ${escapeHtml(productNames)}`);
  }

  if (invoiceUrl) {
    lines.push("");
    lines.push(
      `<a href="${escapeHtml(invoiceUrl)}">🧾 Voir la facture</a>`
    );
  }

  if (customerUrl) {
    lines.push(
      `<a href="${escapeHtml(customerUrl)}">👤 Voir le client</a>`
    );
  }

  return lines.join("\n");
}

function buildMessage(payload) {
  const action = (payload.action || "").trim();

  if (action.startsWith("helpdesk_")) {
    return buildHelpdeskMessage(payload);
  }

  if (action === "service_upgraded") {
    return buildServiceUpgradedMessage(payload);
  }

  if (action === "service_renewed") {
    return buildServiceRenewedMessage(payload);
  }

  if (action === "checkout_completed") {
    return buildCheckoutCompletedMessage(payload);
  }
  return [
    "<b>ℹ️ Événement reçu</b>",
    escapeHtml(`Action: ${action || "non spécifiée"}`),
    "",
    escapeHtml(JSON.stringify(payload, null, 2)),
  ].join("\n");
}

app.post("/webhook", async (req, res) => {
  const jsonData = req.body;

  if (!jsonData || typeof jsonData !== "object") {
    return res
      .status(400)
      .json({ status: "error", error: "JSON invalide ou manquant" });
  }

  const payload =
    typeof jsonData.payload === "object" && jsonData.payload !== null
      ? jsonData.payload
      : jsonData;

  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return res.status(500).json({
      status: "error",
      error:
        "TELEGRAM_BOT_TOKEN ou TELEGRAM_CHAT_ID non configurés dans les variables d'environnement",
    });
  }

  const message = buildMessage(payload);

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    await axios.post(
      url,
      {
        chat_id: TELEGRAM_CHAT_ID,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      },
      { timeout: 10000 }
    );

    return res.json({ status: "ok" });
  } catch (err) {
    console.error("Erreur lors de l'envoi à Telegram:", err.message);
    return res
      .status(502)
      .json({ status: "error", error: err.message || "Erreur Telegram" });
  }
});

app.get("/health", (req, res) => {
  res.json({ status: "up" });
});

const HOST = process.env.HOST || "0.0.0.0";
const PORT = parseInt(process.env.PORT || "8001", 10);

app.listen(PORT, HOST, () => {
  console.log(`Webhook listening on http://${HOST}:${PORT}`);
});
