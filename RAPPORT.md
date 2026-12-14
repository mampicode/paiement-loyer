# Rapport d'intervention — 14/12/2026

## À faire par vous

1. **Changer le mot de passe d'application Gmail et le mot de passe Oracle** : ils étaient écrits dans
   `application.properties`, donc dans l'historique git poussé sur GitHub. Ils sont maintenant dans
   `application-local.properties` (ignoré), mais l'historique les contient toujours.
2. Créer la clé Groq (voir README) : aucune réponse d'IA réelle n'a encore été testée.
3. Tester avec Oracle (liste dans le README).

## Bugs corrigés

### Sécurité
- Tous les endpoints étaient ouverts sans authentification.
- Mots de passe stockés en clair et renvoyés par l'API. Désormais BCrypt ; un ancien mot de passe en
  clair reste accepté et est haché à la connexion suivante (**la valeur en base change alors**).
- Mot de passe temporaire fixe `123456` remplacé par un mot de passe aléatoire.
- Un locataire pouvait enregistrer un paiement directement « VALIDE ».
- Lecture de fichiers arbitraires via `/documents/file/..` et noms de fichiers d'envoi non assainis.
- Code OTP essayable sans limite.
- Corps de requête pouvant écraser un enregistrement existant via son identifiant.

### Fonctionnel
- Cloche de notifications du locataire : plantage (import manquant).
- Page Rapports entièrement à zéro (fonction manquante) ; « Montant attendu » faux.
- Tableau de bord admin : lots occupés à 0/0, impayés affichant un nombre en « Ar ».
- Mois « Marseille » et « Auguste » au lieu de Mars et Août à l'enregistrement d'un paiement
  (les anciennes valeurs restent reconnues).
- Lots créés « LIBRE » alors que le backend attendait « DISPONIBLE » ; modification d'un lot remettant
  à zéro les champs non envoyés ; modification d'un contrat ou profil effaçant des champs.
- Solde d'un contrat calculé comme « un loyer moins tous les paiements ».
- Revalidation possible d'un paiement déjà validé ou annulé ; double résiliation.
- Messages d'erreur métier perdus (erreur 500 sans texte).
- Données fictives affichées (noms, logements, adresses, années figées) ; paiements en attente affichés
  « Validé » ; rôles « Utilisateur » dans la liste des comptes ; pagination des foyers figée.
- Ancien formulaire de paiement non utilisé, avec données fictives et faux succès : supprimé.
- Chatbot DeepSeek précédent (payant, sans accès aux données, rôle fourni par le navigateur) : remplacé.

## Vérifications

| Vérification | Résultat |
|---|---|
| Compilation Maven | réussie |
| 11 tests d'intégration sur SQLite | 11 réussis |
| Build de production du frontend | réussi (avertissement : fichier JS > 500 ko) |
| `npm run lint` | **échoue** : environ 70 erreurs de style antérieures (variables inutilisées, règles React) |
| Navigateur : connexion, tableaux de bord, rapports, paiements, contrats, comptes, foyers, lots, chatbot des deux rôles, mobile | vérifiés sur SQLite, sans clé IA |
| IA réelle (Groq/Gemini) | **non testée** (pas de clé) ; succès, quota, clé refusée, panne et réponse vide testés avec un faux serveur |
| Délai d'attente et erreur réseau IA | gérés dans le code, non testés |
| Oracle | **non testé** |
| Envoi réel d'e-mails | non testé |
| Formulaires de création (foyer, lot, contrat, inscription, réclamation) dans le navigateur | non testés |

## Fichiers

- Créés (backend) : `chat/`, `security/`, `util/Periodes`, `service/EcheancierService`,
  `config/ApiExceptionHandler`, `config/DonneesDemo`, `application-dev-sqlite.properties`,
  `application-prod-oracle.properties`.
- Créés (frontend) : `components/ChatMarkdown.jsx`, `components/SecureFile.jsx`.
- Modifiés : contrôleurs, services, `pom.xml` (SQLite), `application.properties`, pages et services React,
  widget et style du chatbot. Liste exacte : `git status`.
- Supprimé : `DeepSeekChatService.java`.

## Restant à traiter

- Aucune fiche d'impayé n'est créée automatiquement : la page Impayés et la vue d'ensemble peuvent
  afficher 0 alors que le chatbot signale des retards calculés depuis les contrats.
- L'espace locataire calcule encore certains soldes dans le navigateur, avec des règles proches mais non
  identiques à celles du backend.
- Pas de changement de mot de passe obligatoire à la première connexion, ni de limite d'essais à la
  connexion ; « mot de passe oublié » indique si un e-mail existe.
- Limites de requêtes gardées en mémoire (remises à zéro au redémarrage).
- L'application ne gère ni propriétaires, ni téléchargement de contrat ou de quittance.
- Des fichiers envoyés par des utilisateurs (`uploads/`) sont versionnés dans git.
- Trois fichiers fragments dans `gestionloyer/` et `gestionloyer-web/` (anciens noms) étaient déjà
  supprimés localement avant cette intervention ; non modifiés.
