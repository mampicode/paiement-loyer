# Gestion-Loyer (Akany FLM)

Backend Spring Boot (`gestion-loyer/`), frontend React/Vite (`gestion-loyer-web/`). Java 17, Node.js.

## Lancer (PowerShell)

Backend avec **Oracle** (profil par défaut) :

```powershell
cd E:\gestion-loyer\gestion-loyer; .\mvnw.cmd spring-boot:run
```

Backend avec **SQLite** (développement et tests) :

```powershell
cd E:\gestion-loyer\gestion-loyer; .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev-sqlite"
```

Frontend (http://localhost:5173) :

```powershell
cd E:\gestion-loyer\gestion-loyer-web; npm install; npm run dev
```

Tests (SQLite temporaire, faux fournisseur IA, aucun e-mail envoyé) :

```powershell
cd E:\gestion-loyer\gestion-loyer; .\mvnw.cmd test
```

Lancez les commandes backend depuis le dossier `gestion-loyer/` : c'est là que sont lus
`application-local.properties`, `uploads/` et la base SQLite.

### Comptes de démonstration SQLite

Créés seulement si la base SQLite est vide : `admin@demo.test`, `locataire1@demo.test`,
`locataire2@demo.test`, mot de passe `DemoLocal#2026`. Pour repartir de zéro, supprimez
`gestion-loyer-dev.db*`. En SQLite, envoi d'e-mails compris, l'application se comporte normalement :
les e-mails partent réellement si `MAIL_USERNAME`/`MAIL_PASSWORD` sont renseignés.

## Configuration

Secrets dans `gestion-loyer/application-local.properties` (ignoré par git) ou en variables
d'environnement. Ne les remettez pas dans `application.properties`.

| Variable | Rôle |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Oracle (URL par défaut : `localhost:1521/XEPDB1`) |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | SMTP Gmail |
| `APP_AUTH_SECRET` | Signature des sessions (32 caractères minimum) |
| `AI_PROVIDER` | `groq` (défaut), `gemini` ou `deepseek` |
| `AI_API_KEY` | Clé du fournisseur |
| `AI_MODEL`, `AI_BASE_URL` | Facultatifs (remplacent les valeurs par défaut) |
| `AI_FALLBACK_PROVIDER`, `AI_FALLBACK_API_KEY`, `AI_FALLBACK_MODEL`, `AI_FALLBACK_BASE_URL` | Fournisseur de secours |
| `VITE_API_BASE_URL` (frontend) | URL de l'API si différente de `http://<hôte>:8080/api` |

## Activer le chatbot IA

1. Créez une clé gratuite sur https://console.groq.com/keys (vous acceptez vous-même les conditions).
2. Ajoutez `AI_API_KEY=...` dans `gestion-loyer/application-local.properties`.
3. Redémarrez le backend.

Sans clé, ou si le fournisseur échoue, le chatbot répond quand même à partir des données calculées
par le backend et affiche la raison.

**Fournisseur : Groq**, modèle `openai/gpt-oss-120b` (API compatible OpenAI, rapide). Le quota gratuit
est limité en requêtes et en jetons, et peut changer : vérifiez-le sur
https://console.groq.com/settings/limits. Les chiffres lus dans la documentation publique
(10 requêtes/min, 100/jour, 8 000 jetons/min) ne sont pas confirmés pour l'offre gratuite.
Un bilan administrateur consomme plusieurs milliers de jetons.
Secours possible : `AI_FALLBACK_PROVIDER=gemini` avec une clé Google AI Studio ; avant d'y envoyer de
vraies données, lisez les conditions de Google sur l'usage des requêtes de l'offre gratuite.

## Sécurité du chatbot

- Le modèle n'a ni accès à la base, ni outil, ni possibilité de modifier quoi que ce soit.
- Identité et rôle viennent du jeton, relus en base à chaque requête.
- Un locataire ne reçoit que ses données ; coordonnées, mots de passe et pièces ne sont jamais transmis.
- Côté administrateur, les noms sont remplacés par `LOC-n` avant l'envoi et restaurés au retour.
  Le texte tapé par l'utilisateur est transmis tel quel.
- Limites : 10 questions/minute et 150/jour par utilisateur, 1 000 caractères par question.

## Règle de calcul des retards

Un loyer par mois, exigible le 5 ; seul un paiement `VALIDE` solde un mois. Les contrats résiliés ne
génèrent pas d'arriérés (la date de résiliation n'est pas enregistrée).

## Oracle

Le profil `prod-oracle` ne modifie jamais le schéma (`ddl-auto=none`). **La compatibilité Oracle de
cette version n'a pas été testée** (aucun serveur disponible). À vérifier dès que possible :
démarrage, connexion admin et locataire, création d'un foyer, d'un lot, d'un contrat, déclaration puis
validation d'un paiement, envoi d'un justificatif, questions au chatbot.
