# Miss Gamba — Plateforme de vote

Plateforme officielle de vote Miss Gamba. Next.js 14 App Router + Supabase + CinetPay (Mobile Money Gabon).

---

## Stack

- **Frontend** : Next.js 14 (App Router), TypeScript strict, styled-jsx
- **Base de données** : Supabase (PostgreSQL + Realtime + Storage)
- **Paiement** : CinetPay (Airtel Money & Moov Money Gabon, XAF)
- **Déploiement** : Vercel

---

## Installation

### 1. Prérequis

- Node.js 18+
- Compte [Supabase](https://supabase.com)
- Compte [CinetPay](https://cinetpay.com)
- Compte [Vercel](https://vercel.com) (ou autre hébergeur Next.js)

---

### 2. Cloner et installer les dépendances

```bash
git clone <repo>
cd miss-gamba
npm install
```

---

### 3. Configurer Supabase

1. Créer un nouveau projet sur [app.supabase.com](https://app.supabase.com)
2. Aller dans **SQL Editor** et exécuter le contenu de `schema.sql` en une seule fois
3. Récupérer les clés dans **Project Settings > API** :
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY`

---

### 4. Configurer CinetPay

1. Créer un compte sur [cinetpay.com](https://cinetpay.com)
2. Récupérer votre **API Key** et **Site ID** dans le tableau de bord CinetPay
3. Dans les paramètres CinetPay, configurer :
   - **Notify URL** : `https://votre-domaine.vercel.app/api/payment/notify`
   - **Return URL** : `https://votre-domaine.vercel.app/api/payment/return`

---

### 5. Variables d'environnement

Copier `.env.local.example` vers `.env.local` :

```bash
cp .env.local.example .env.local
```

Remplir toutes les variables :

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

CINETPAY_APIKEY=votre_api_key_cinetpay
CINETPAY_SITE_ID=votre_site_id_cinetpay

NEXT_PUBLIC_APP_URL=https://votre-domaine.vercel.app

ADMIN_SESSION_SECRET=un_secret_tres_long_et_aleatoire_32_chars_min
ADMIN_PASSWORD_HASH=sha256_de_votre_mot_de_passe
```

#### Générer ADMIN_PASSWORD_HASH

```bash
node -e "const c=require('crypto'); console.log(c.createHash('sha256').update('VOTRE_MOT_DE_PASSE').digest('hex'))"
```

Remplacer `VOTRE_MOT_DE_PASSE` par votre vrai mot de passe.

---

### 6. Lancer en local

```bash
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000)

- Page publique : `http://localhost:3000`
- Classement : `http://localhost:3000/classement`
- Admin (accès direct uniquement) : `http://localhost:3000/login`

---

### 7. Déployer sur Vercel

```bash
npm install -g vercel
vercel
```

Ajouter toutes les variables d'environnement dans **Vercel > Project > Settings > Environment Variables**.

> Important : mettre `NEXT_PUBLIC_APP_URL` à votre URL Vercel finale (ex: `https://miss-gamba.vercel.app`)

---

## Structure du projet

```
miss-gamba/
├── app/
│   ├── (public)/              # Pages publiques avec navbar
│   │   ├── layout.tsx
│   │   ├── page.tsx           # Grille des candidates
│   │   └── classement/
│   │       └── page.tsx       # Leaderboard Realtime
│   ├── admin/
│   │   └── page.tsx           # Dashboard admin (5 onglets)
│   ├── login/
│   │   └── page.tsx           # Page de connexion admin
│   ├── api/
│   │   ├── payment/
│   │   │   ├── initiate/      # POST: init paiement CinetPay
│   │   │   ├── notify/        # POST: webhook CinetPay
│   │   │   └── return/        # GET: retour après paiement
│   │   └── admin/
│   │       ├── login/         # POST: authentification admin
│   │       ├── candidates/    # GET/POST: liste & création
│   │       │   └── [id]/      # PATCH/DELETE: mise à jour
│   │       ├── upload-logo/   # POST: upload logo & paramètres
│   │       └── stats/         # GET: KPIs dashboard
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── Navbar.tsx
│   ├── CandidateCard.tsx
│   └── VoteModal.tsx
├── lib/
│   ├── supabase.ts            # Clients Supabase (public + admin)
│   ├── auth.ts                # Auth admin (HMAC-SHA256)
│   └── packs.ts               # Définition des packs de votes
├── schema.sql                 # Schéma SQL complet Supabase
├── .env.local.example
└── README.md
```

---

## Packs de votes

| Pack | Votes | Prix (XAF) | Note |
|------|-------|-----------|------|
| Premier vote | 1 | 200 | Pack découverte |
| Standard | 5 | 500 | |
| Populaire | 10 | 1 000 | |
| Pro | 25 | 2 000 | |
| VIP | 50 | 3 500 | |

---

## Sécurité

- **Admin** : Token JWT signé HMAC-SHA256, stocké en localStorage, vérifié côté serveur sur chaque route `/api/admin/*`
- **Webhook** : Vérification du `cpm_site_id` + appel de confirmation à l'API CinetPay
- **Idempotence** : Une transaction ne peut être créditée qu'une seule fois (contrôle `status = 'pending'` avant mise à jour)
- **RLS Supabase** : Candidates lisibles publiquement, toutes les autres tables accessibles uniquement en `service_role`
- **Votes atomiques** : Fonction RPC `increment_candidate_votes` pour éviter les race conditions

---

## Maintenance

### Ajouter une candidate
Via le panneau admin `/login` > onglet **Ajouter**

### Ajuster les votes manuellement
Via le panneau admin > onglet **Stimulation** (chaque ajustement est loggé dans `admin_adjustments`)

### Changer le logo / nom de l'événement
Via le panneau admin > onglet **Paramètres**
