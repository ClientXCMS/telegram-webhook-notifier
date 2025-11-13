# 📡 Telegram Webhook Notifier

Envoi automatique d’alertes Telegram pour tous les événements CLIENTXCMS :

* 🟦 Helpdesk : création, réponses, fermeture
* 🟧 Services : renouvellement, upgrade
* 🟩 Paiements : commande payée

Ce projet fournit **deux implémentations** :

| Langage    | Fichier  | Description                                          |
| ---------- | -------- | ---------------------------------------------------- |
| 🐍 Python  | `bot.py` | Version Flask simple, performante, facile à héberger |
| 🟨 Node.js | `bot.js` | Version Express avec logique identique               |

---

# 📁 Structure du projet

```
/webhook-bot/
│
├── bot.py      # Version Python + Flask
├── bot.js      # Version Node.js + Express
├── .env        # Configuration
└── README.md   # Documentation
```

---

# 🧩 1. Prérequis

## 🔐 Variables d’environnement (obligatoires)

À définir dans un `.env` :

```
TELEGRAM_BOT_TOKEN=xxxxxxxxxxxxxxxxxxxxxx
TELEGRAM_CHAT_ID=123456789
HOST=0.0.0.0
PORT=8001
```

## 🐍 Pour la version Python

```
python3.x
pip install flask requests python-dotenv
```

## 🟨 Pour la version Node.js

```
node >= 18
npm install express axios dotenv
```

---

# 🚀 2. Installation

Clone le dossier :

```bash
git clone https://github.com/ClientXCMS/telegram-webhook-notifier.git
cd telegram-webhook-notifier
cp .env.example .env
```

---

# 🧪 3. Lancement local

## Python

```bash
python3 bot.py
```

## Node.js

```bash
node bot.js
```

Ton bot écoute maintenant sur :

```
http://localhost:8001/webhook
```

---

# ⚙️ 4. Démarrage via Pterodactyl (recommandé)

## 4.1 Créer un nouveau serveur

Dans Pterodactyl :

➡ **Créer un serveur**
➡ Sélectionner un **egg Python 3** *ou* **egg Node.js**
➡ Définir ton port : **8001**

## 4.2 Déposer les fichiers

Dans le gestionnaire de fichiers :

* `bot.py`
* `bot.js`
* `.env`
* `requirements.txt` (Python)
* `package.json` + `package-lock.json` (Node)

## 4.3 Démarrage Python

Dans "Startup Command" :

```
python3 bot.py
```

## 4.4 Démarrage Node.js

```
node bot.js
```

Le webhook reste en ligne tant que le serveur tourne.

---

# 🔥 5. Démarrage via systemd (Linux)

## Python

Créer `/etc/systemd/system/webhook-python.service` :

```ini
[Unit]
Description=CLIENTXCMS Webhook Bot (Python)
After=network.target

[Service]
User=root
WorkingDirectory=/opt/webhook-bot
ExecStart=/usr/bin/python3 /opt/webhook-bot/bot.py
Restart=always
EnvironmentFile=/opt/webhook-bot/.env

[Install]
WantedBy=multi-user.target
```

Activer :

```bash
systemctl daemon-reload
systemctl enable --now webhook-python
```

---

## Node.js

`/etc/systemd/system/webhook-node.service` :

```ini
[Unit]
Description=CLIENTXCMS Webhook Bot (Node.js)
After=network.target

[Service]
User=root
WorkingDirectory=/opt/webhook-bot
ExecStart=/usr/bin/node /opt/webhook-bot/bot.js
Restart=always
EnvironmentFile=/opt/webhook-bot/.env

[Install]
WantedBy=multi-user.target
```

Activer :

```bash
systemctl daemon-reload
systemctl enable --now webhook-node
```

---

# 🔗 6. Configuration côté CLIENTXCMS

L’URL à mettre dans CLIENTXCMS est :

```
https://votre-domaine.tld/webhook
```

Ou :

```
http://IP:8001/webhook
```

## 🟦 Helpdesk

📍 Chemin :
[https://docs.clientxcms.com/settings/helpdesk/helpdesk-settings](https://docs.clientxcms.com/settings/helpdesk/helpdesk-settings)

Dans **Paramètres Helpdesk → Webhook** :
➡ Activer
➡ Coller l'URL `/webhook`

Événements reçus :

* helpdesk_create
* helpdesk_closed
* helpdesk_answered_staff
* helpdesk_answered_customer

---

## 🟧 Renouvellement / Upgrade services

📍 Chemin :
[https://docs.clientxcms.com/settings/provisioning/services#webhook-au-renouvellement](https://docs.clientxcms.com/settings/provisioning/services#webhook-au-renouvellement)

Événements reçus :

* service_renewed
* service_upgraded

---

## 🟦 Webhook de paiement (Checkout Completed)

📍 Chemin :
[https://docs.clientxcms.com/settings/billing/#webhook-de-paiement](https://docs.clientxcms.com/settings/billing/#webhook-de-paiement)

Événement reçu :

* checkout_completed

---
