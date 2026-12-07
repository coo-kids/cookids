# Emballage cadeau — design

Date : 2026-12-07

## Intention

Permettre au client de faire emballer sa commande dans des boîtes cadeaux. C'est surtout une offre pour Noël, et une réponse à des demandes de clients. Les boîtes sont réalisées à la main.

## Objectifs

- Sur la page panier, une case « Ceci est un cadeau ».
- Case cochée : une étape « Votre cadeau » apparaît entre « Panier » et « Coordonnées ». Case décochée : l'étape disparaît.
- L'étape liste les boîtes de `contents/boxes.yml` (photo, description, capacité max en cookies, prix). Le client choisit un nombre par boîte. Un champ commentaire décrit la répartition.
- Le prix des boîtes s'ajoute au total. Le serveur fait autorité sur ce prix.
- Les boîtes et le commentaire apparaissent dans le récapitulatif, l'e-mail de confirmation et le ticket GitHub.

## Non-objectifs

- Aucun contrôle de capacité : pas de compteur, pas de blocage si les boîtes ne contiennent pas tous les cookies. La capacité est une information pour le client.
- Pas de répartition structurée des articles par boîte : le commentaire libre suffit.
- Pas de génération d'images : Cookids fournit les photos.
- Pas d'emballage cadeau pour les commandes groupées (pour l'instant).

## Anti-objectifs

- Accepter un prix de boîte venant du navigateur.
- Modifier les règles existantes (multiples de 12, quantités minimales, commandes groupées, compteur `totalCookies` du ticket GitHub).
- Renuméroter les étapes existantes.

## Approches considérées

1. **Bloc `gift` séparé dans `Order` + port `GiftBoxProvider`** — retenue. Boîtes et cookies restent séparés ; aucune règle existante ne change. Coût : plus de fichiers (modèles, schéma, provider, tests).
2. **Boîtes comme lignes `items`**, `boxes.yml` fusionné dans le catalogue — rejetée. L'e-mail et le ticket les afficheraient sans changement, mais il faudrait exclure les boîtes des contrôles de quantité, du `totalCookies` et des étiquettes de participants.

Côté frontend, une seule approche : la liste des étapes est calculée à partir de l'état « cadeau ».

## Décisions

### Contenu

- `contents/boxes.yml` : liste `boxes` (peut être vide), chaque boîte avec `id`, `name`, `description`, `image` (chemin sous `/images/boxes/`), `capacity` (entier ≥ 1, nombre max de cookies), `price` (≥ 0).
- Schéma fonctionnel Ts.ED (`s.object`, …) dans `packages/domain/schemas/ContentGiftBoxesSchema.ts`, avec test `compile(...)` + `toMatchInlineSnapshot()`. Ids uniques vérifiés au chargement.
- Validation au chargement : côté Vite (`packages/web/src/content/giftBoxes.ts` + `validateContent.ts`) et côté Node (`NodeGiftBoxProvider`).
- `contents/site.yml` reçoit `giftIntro` (ex. « Nos boîtes sont réalisées à la main, une par une. »), ajouté à `SiteContentSchema`.
- Photos définitives fournies par Cookids dans `packages/web/public/images/boxes/`.
- Livraison initiale avec 3 boîtes d'exemple (ex. 6, 12 et 24 cookies) qui réutilisent des photos existantes de `packages/web/public/images/products/` (ex. `cookie-chocolat.jpg`, `pot-cookies.jpg`, `biscuits-noel.jpg`). Cookids les remplace avant la mise en production (merge sur `main`).

### Activation de l'offre

- `boxes: []` désactive l'offre : la case « Ceci est un cadeau » n'apparaît pas, et le serveur rejette toute commande avec `gift` (`OrderValidationError`).
- Un brouillon restauré avec un cadeau alors que l'offre est désactivée (ou avec des ids inconnus) perd sa partie cadeau.

### Commandes groupées

- L'option cadeau n'est pas proposée pour une commande groupée : la case est masquée quand le panier est groupé, et décocher/masquer efface l'état cadeau.
- Le serveur rejette une commande qui contient `gift` et des items avec `participantLabel` (`OrderValidationError`).

### Domaine

- Port `GiftBoxProvider` (`packages/domain/content/GiftBoxProvider.ts`), méthode `getGiftBoxes()`.
- Modèle `OrderGift` : `boxes: OrderGiftBox[]` (`@MinItems(1)`), `comment?: string` (`@MaxLength(500)`, trim à la désérialisation).
- Modèle `OrderGiftBox` : `boxId` (requis), `quantity` (entier, min 1, max raisonnable ex. 50) ; en groupe `!create` : `boxName`, `unitPrice`, getter `total`. Méthode métier `setBox(box)` comme `OrderItem.setProduct()`.
- `Order.gift?: OrderGift`. `Order.total` = total des items + total des boîtes.
- `OrderService.create()` : nouvelle étape `resolveGiftBoxes(order)`. Si `gift` est présent : rejet si la commande est groupée ou si aucune boîte n'est configurée ; ensuite chaque `boxId` doit exister, sinon `OrderValidationError`. Puis `setBox()`. Doublons de `boxId` : rejetés.
- Tests de compile pour `OrderGift` et `OrderGiftBox`, tests `OrderService` via `DITest.invoke()`.

### Infrastructure

- `NodeGiftBoxProvider` lit `contents/boxes.yml` (même modèle que `NodeCatalogProvider`, mise en cache).
- Déclaré dans `packages/infrastructure/config/index.ts` avec `useClass`.
- `GmailMailService` : section « Emballage cadeau » (tableau boîte / quantité / prix, puis commentaire) avant le total.
- `GitHubOrderRepository` : section `## Emballage cadeau` dans le corps du ticket. `totalPrice` inclut les boîtes. `totalCookies` inchangé.

### Frontend

- Case « Ceci est un cadeau » sur l'étape panier, sous le récapitulatif.
- Étapes affichées : Panier (1), Votre cadeau (icône cadeau `Gift` de `lucide-vue-next` au lieu d'un numéro, seulement si cadeau), Coordonnées (2), Récapitulatif (3), Confirmation (4). Le libellé d'en-tête de l'étape cadeau est « Étape facultative ».
- Étape « Votre cadeau » : `giftIntro`, grille de boîtes (photo, nom, description, « jusqu'à N cookies », prix), `QuantitySelector` par boîte, champ commentaire (500 car. max). « Continuer » actif dès qu'une boîte a une quantité ≥ 1. Bouton retour vers le panier.
- « Valider mon panier » mène à l'étape cadeau si la case est cochée, sinon aux coordonnées. Le retour depuis les coordonnées suit la même logique.
- Décocher la case efface les boîtes et le commentaire.
- État cadeau (coché, quantités, commentaire) persisté dans le brouillon `useCheckoutDraft` (`localStorage`), relu avec validation (ids connus, quantités entières). Effacé avec le brouillon (`clear()`), donc après succès ou vidage du panier.
- Le récapitulatif affiche les boîtes, le commentaire et le total incluant les boîtes. `OrderReview` envoie `gift: { boxes: [{ boxId, quantity }], comment }` sans aucun prix.
- Le prix affiché côté SPA est indicatif (lu dans `boxes.yml`) ; le serveur recalcule.
- Tailwind uniquement, boutons via `AppButton`.

## Contraintes

- Conventions de `AGENTS.md` : un fichier par modèle/DTO/adaptateur, tests co-localisés en `describe`/`it`, `deserialize(..., { useAlias: false })`.
- Vérification : `pnpm run typecheck`, `pnpm run test`, `pnpm run build`.

## Laissé au builder

- Découpage exact des composants Vue (ex. `GiftStep.vue`, `GiftBoxCard.vue`).
- Représentation interne de l'étape courante (ex. identifiants de chaîne `"cart" | "gift" | "details" | …` plutôt que des nombres).
- Mise en page de la section cadeau dans l'e-mail et le ticket.
