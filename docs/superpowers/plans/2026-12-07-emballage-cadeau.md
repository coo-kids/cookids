# Emballage cadeau — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permettre au client de cocher « Ceci est un cadeau », de choisir des boîtes cadeaux paramétrées dans `contents/boxes.yml` dans une étape « Votre cadeau », et de les retrouver (prix recalculé par le serveur) dans le récapitulatif, l'e-mail et le ticket GitHub.

**Architecture:** Un bloc facultatif `Order.gift` (`OrderGift` → `OrderGiftBox[]`) est résolu par `OrderService` via un nouveau port `GiftBoxProvider` (implémenté par `NodeGiftBoxProvider`). Côté SPA, `useCheckoutDraft` porte l'état cadeau et l'étape courante devient un identifiant de chaîne ; la liste des étapes du stepper est calculée.

**Tech Stack:** Ts.ED (`@tsed/schema`, `@tsed/json-mapper`, `@tsed/ajv`, `@tsed/di`), Vue 3 + Tailwind, Vitest, pnpm.

**Spec:** `docs/superpowers/specs/2026-12-07-emballage-cadeau-design.md`

## Global Constraints

- **Ne pas commiter.** L'utilisateur a demandé aucun commit. Pas d'étape `git commit`.
- Conventions `AGENTS.md` : un fichier par modèle/schéma/adaptateur/utilitaire réutilisable ; tests co-localisés, `describe` + `it` ; chaque modèle et schéma Ts.ED a un test `compile(...)` avec `toMatchInlineSnapshot()` ; `deserialize(..., { useAlias: false })` ; `DITest.invoke()` pour les doubles.
- Schémas YAML : API fonctionnelle `s.object`, `s.string`, `s.array`… ; validation au chargement (Vite et Node), pas de script séparé.
- Ne jamais accepter un prix de boîte venant du navigateur. Le SPA n'envoie que `{ boxId, quantity }` et `comment`.
- `totalCookies` du ticket GitHub inchangé ; règles existantes (multiples, minimums, commandes groupées) inchangées.
- Commande groupée = au moins un item avec `participantLabel` (serveur) / `cart.isGrouped` (SPA) : pas d'option cadeau.
- `boxes: []` désactive l'offre.
- Quantité par boîte : entier 1 à 48 (48 = plafond de `QuantitySelector`). Commentaire : 500 caractères max, trimé.
- Textes : case « Ceci est un cadeau » ; titre d'étape « Votre cadeau » ; en-tête « Étape facultative » ; libellé stepper « Cadeau ».
- Tailwind dans les templates, boutons via `AppButton`, pas de nouvelle feuille CSS.
- Les inline snapshots vides sont remplis au premier `pnpm vitest run <fichier>` ; relire le snapshot généré avant de continuer.
- Vérification finale : `pnpm run typecheck`, `pnpm run test`, `pnpm run build`.

## Review Focus

1. Commentaire cadeau contenant du HTML (`<a href=…>`) : échappé dans l'e-mail (Task 4).
2. Brouillon restauré avec une boîte retirée de `boxes.yml`, ou avec l'offre désactivée : la boîte inconnue est ignorée ; sans boîte connue restante et offre désactivée, l'état cadeau est remis à zéro (Task 5).
3. Le client coche « cadeau » puis passe le panier en commande groupée : l'état cadeau est effacé et l'étape disparaît (Task 6).
4. Cadeau coché mais toutes les quantités revenues à 0, puis rechargement sur l'étape coordonnées ou récapitulatif : l'étape courante revient à « gift » ; le récapitulatif n'envoie jamais `gift` avec une liste vide (Tasks 5 et 7).
5. Ancien brouillon `localStorage` avec `step: 2` ou `3` numérique : migré vers `"details"` / `"review"` sans perte des coordonnées (Task 5).

---

### Task 1: Contenu des boîtes (schéma, YAML, chargement SPA)

**Files:**
- Create: `packages/domain/schemas/ContentGiftBoxSchema.ts` + `.test.ts`
- Create: `packages/domain/schemas/ContentGiftBoxesSchema.ts` + `.test.ts`
- Create: `packages/domain/schemas/assertGiftBoxes.ts` + `.test.ts`
- Create: `contents/boxes.yml`
- Create: `packages/web/src/content/giftBoxes.ts`
- Modify: `packages/web/src/content/validateContent.ts`
- Modify: `packages/domain/schemas/SiteContentSchema.ts` (+ son test snapshot), `contents/site.yml`

**Interfaces:**
- Produces:
  - `ContentGiftBoxSchema = s.object({ id: s.string().minLength(1).maxLength(80).required(), name: s.string().minLength(1).maxLength(120).required(), description: s.string().minLength(1).maxLength(240).required(), image: s.string().minLength(1).maxLength(200).required(), capacity: s.integer().minimum(1).required(), price: s.number().minimum(0).multipleOf(0.01).required() })`
  - `type ContentGiftBox = s.infer<typeof ContentGiftBoxSchema>`
  - `ContentGiftBoxesSchema = s.object({ boxes: s.array(ContentGiftBoxSchema).required() })` (pas de `minItems`) ; `type ContentGiftBoxes = { boxes: ContentGiftBox[] }`
  - `assertGiftBoxes(content: ContentGiftBoxes): ContentGiftBoxes` — lève une `Error` si deux boîtes ont le même `id`.
  - `validateGiftBoxes(content: unknown): Promise<ContentGiftBoxes>` dans `validateContent.ts`
  - `giftBoxes: ContentGiftBox[]` exporté par `packages/web/src/content/giftBoxes.ts`
  - `SiteContent.giftIntro: string` (`s.string().maxLength(240).required()`)

- [ ] **Step 1: Écrire les tests** — `ContentGiftBoxSchema.test.ts` et `ContentGiftBoxesSchema.test.ts` : `expect(compile(X)).toMatchInlineSnapshot()`. `assertGiftBoxes.test.ts` : `it("accepte une liste vide")` → `assertGiftBoxes({ boxes: [] })` retourne l'entrée ; `it("rejette deux boîtes avec le même id")` → `toThrow(/noel-12/)` pour deux boîtes `id: "noel-12"`.
- [ ] **Step 2: Lancer** `pnpm vitest run packages/domain/schemas` — attendu : FAIL (modules absents).
- [ ] **Step 3: Implémenter** les deux schémas et `assertGiftBoxes`.
- [ ] **Step 4: Écrire `contents/boxes.yml`** avec 3 exemples :

```yaml
boxes:
  - id: petit-ecrin
    name: Petit écrin
    description: Une petite boîte en carton kraft, nouée à la main d'un ruban rouge.
    image: /images/products/cookie-chocolat.jpg
    capacity: 6
    price: 2.50
  - id: boite-noel
    name: Boîte de Noël
    description: Notre boîte de fête, décorée à la main, idéale sous le sapin.
    image: /images/products/biscuits-noel.jpg
    capacity: 12
    price: 4.00
  - id: grande-boite
    name: Grande boîte à partager
    description: Une grande boîte pour toute la famille, fermée d'un ruban fait main.
    image: /images/products/pot-cookies.jpg
    capacity: 24
    price: 6.00
```

- [ ] **Step 5: Ajouter `giftIntro`** au schéma du site et à `contents/site.yml` : `giftIntro: Nos boîtes sont réalisées à la main, une par une.` Ajouter `validateGiftBoxes` (validate + `assertGiftBoxes`) et `packages/web/src/content/giftBoxes.ts` (même modèle que `catalog.ts`, import `../../../../contents/boxes.yml`).
- [ ] **Step 6: Lancer** `pnpm vitest run packages/domain/schemas` — attendu : PASS ; relire les snapshots (dont `SiteContentSchema` mis à jour avec `-u`).

---

### Task 2: Modèles de commande `OrderGiftBox`, `OrderGift`, `Order.gift`

**Files:**
- Create: `packages/domain/models/OrderGiftBox.ts` + `.test.ts`
- Create: `packages/domain/models/OrderGift.ts` + `.test.ts`
- Modify: `packages/domain/models/Order.ts`, `packages/domain/models/Order.test.ts`

**Interfaces:**
- Consumes: `ContentGiftBox` (Task 1)
- Produces:
  - `class OrderGiftBox { boxId: string (@Required); quantity: number (@Required @Integer @Minimum(1) @Maximum(48)); boxName: string (@Groups("!create")); unitPrice: number (@Groups("!create")); get total(): number (@Groups("!create")); setBox(box: ContentGiftBox): this }` — `setBox` copie `name` → `boxName` et `price` → `unitPrice`.
  - `class OrderGift { boxes: OrderGiftBox[] (@Required @CollectionOf(OrderGiftBox) @MinItems(1) @ForwardGroups); comment?: string (@MaxLength(500), @OnDeserialize trim); get total(): number (@Groups("!create")) }`
  - `Order.gift?: OrderGift` (`@Property(OrderGift)` + `@ForwardGroups()`). `Order.total` = somme des items + `(this.gift?.total ?? 0)`.

- [ ] **Step 1: Écrire les tests** — compile snapshots de `OrderGiftBox` et `OrderGift` (groupe `response`, comme `Order.test.ts`) ; `it("calcule le total des boîtes")` : `deserialize({ boxes: [{ boxId: "a", quantity: 2 }] }, { type: OrderGift, useAlias: false })`, `setBox({ …, price: 4 })` → `gift.total === 8` ; dans `Order.test.ts`, `it("ajoute le prix des boîtes au total")` : items total 12 + boîtes 8 → `order.total === 20` ; mettre à jour le snapshot `Order` existant.
- [ ] **Step 2: Lancer** `pnpm vitest run packages/domain/models` — attendu : FAIL.
- [ ] **Step 3: Implémenter** les modèles et la modification de `Order`.
- [ ] **Step 4: Lancer** `pnpm vitest run packages/domain/models` — attendu : PASS ; relire les snapshots.

---

### Task 3: Port `GiftBoxProvider`, adaptateur Node et règles serveur

**Files:**
- Create: `packages/domain/content/GiftBoxProvider.ts`
- Create: `packages/infrastructure/content/NodeGiftBoxProvider.ts` + `.test.ts`
- Modify: `packages/infrastructure/config/index.ts`
- Modify: `packages/domain/services/OrderService.ts`, `OrderService.test.ts`
- Modify: `packages/server/handlers/orders/handler.test.ts`

**Interfaces:**
- Consumes: `ContentGiftBoxesSchema`, `assertGiftBoxes` (Task 1) ; `OrderGift`, `OrderGiftBox.setBox` (Task 2)
- Produces:
  - `abstract class GiftBoxProvider { abstract getGiftBoxes(): Promise<ContentGiftBox[]> }`
  - `NodeGiftBoxProvider extends GiftBoxProvider` — lit `contents/boxes.yml`, valide, `assertGiftBoxes`, met en cache la promesse (comme `NodeCatalogProvider`).
  - `OrderService.resolveGiftBoxes(order: Order): Promise<void>` (protected), appelée dans `create()` après `resolveProducts`.

Messages `OrderValidationError` (exacts) :
- commande groupée : `"L'emballage cadeau n'est pas disponible pour une commande groupée."`
- aucune boîte configurée : `"L'emballage cadeau n'est pas disponible."`
- `boxId` en double : `"Chaque boîte cadeau ne peut apparaître qu'une fois."`
- `boxId` inconnu : `"Une boîte cadeau demandée n'existe pas."`

- [ ] **Step 1: Écrire les tests** — `NodeGiftBoxProvider.test.ts` : `it("valide les boîtes et les met en cache")` (même forme que `NodeCatalogProvider.test.ts`) et `it("rejette des ids en double")`. `OrderService.test.ts` (ajouter un `TestGiftBoxProvider` injecté via `DITest.invoke`) : `it("applique le prix des boîtes depuis le contenu")` → `order.gift.boxes[0].unitPrice === 4`, `boxName === "Boîte de Noël"`, `order.total` inclut 8 € pour 2 boîtes ; un `it` par message d'erreur ci-dessus ; `it("accepte une commande sans cadeau quand aucune boîte n'est configurée")`. `handler.test.ts` : `it("ignore le prix d'une boîte envoyé par le navigateur")` → payload `gift: { boxes: [{ boxId: "boite-noel", quantity: 1, unitPrice: 0, total: 0 }], comment: "  Une pour Léa  " }` → réponse `order.total === 16` (12 + 4) et `order.gift.comment === "Une pour Léa"`.
- [ ] **Step 2: Lancer** `pnpm vitest run packages/domain/services packages/infrastructure/content packages/server` — attendu : FAIL.
- [ ] **Step 3: Implémenter** le port, l'adaptateur, la déclaration `{ token: GiftBoxProvider, useClass: NodeGiftBoxProvider }` dans `config/index.ts`, et `resolveGiftBoxes` (ordre des contrôles : groupé, vide, doublons, inconnus, puis `setBox`). Une commande sans `gift` ne lit pas les boîtes.
- [ ] **Step 4: Lancer** la même commande — attendu : PASS.

---

### Task 4: Section « Emballage cadeau » dans l'e-mail et le ticket GitHub

**Files:**
- Modify: `packages/infrastructure/services/GmailMailService.ts` + `.test.ts`
- Modify: `packages/infrastructure/repositories/GitHubOrderRepository.ts` + `.test.ts`

**Interfaces:**
- Consumes: `Order.gift` résolu (Task 2/3) : `boxes[].boxName`, `quantity`, `unitPrice`, `total`, `comment`.

Rendu :
- E-mail : après le tableau des articles, avant le total : `<h2>Emballage cadeau</h2>` + tableau `Boîte | Quantité | Total` + `<p><strong>Commentaire :</strong> …</p>` si commentaire. `boxName` et `comment` passent par `escapeHtml`.
- Ticket : après le tableau des articles, avant `**Total**` : `## Emballage cadeau` + tableau `| Boîte | Quantité | Prix unitaire | Sous-total |` + `**Commentaire :** …` si commentaire. `totalPrice` = `order.total` (inclut déjà les boîtes).

- [ ] **Step 1: Écrire les tests** — Gmail : `it("présente l'emballage cadeau et échappe le commentaire")` → le HTML contient `Emballage cadeau`, `Boîte de Noël`, `&lt;b&gt;Léa&lt;/b&gt;` pour le commentaire `<b>Léa</b>`, et pas `<b>Léa</b>`. GitHub : `it("ajoute l'emballage cadeau au détail de l'issue")` → le corps contient `## Emballage cadeau`, `| Boîte de Noël | 2 | 4.00 € | 8.00 € |` et `**Commentaire :** Une pour Léa` ; le champ `totalCookies` ne change pas. Une commande sans cadeau ne contient pas `Emballage cadeau` (assertion ajoutée à un test existant).
- [ ] **Step 2: Lancer** `pnpm vitest run packages/infrastructure/services packages/infrastructure/repositories` — attendu : FAIL.
- [ ] **Step 3: Implémenter** les deux sections.
- [ ] **Step 4: Relancer** — attendu : PASS.

---

### Task 5: État cadeau et étapes dans le brouillon (SPA)

**Files:**
- Modify: `packages/web/src/composables/useCheckoutDraft.ts` + `.test.ts`
- Create: `packages/web/src/types/GiftSelection.ts`
- Create: `packages/web/src/composables/useGiftSelection.ts` + `.test.ts`

**Interfaces:**
- Consumes: `giftBoxes` (Task 1)
- Produces:
  - `type CheckoutStep = "cart" | "gift" | "details" | "review"` (exporté depuis `useCheckoutDraft.ts`)
  - `interface GiftSelection { enabled: boolean; quantities: Record<string, number>; comment?: string }`
  - `useCheckoutDraft()` retourne en plus `gift: Ref<GiftSelection>`, `setGiftEnabled(enabled: boolean)` (désactiver remet `quantities = {}` et `comment = undefined`), `setGiftBoxQuantity(boxId: string, quantity: number)` (0 supprime la clé), `setGiftComment(comment: string)`. `saveStep(step: CheckoutStep)`. `clear()` remet aussi `gift` à `{ enabled: false, quantities: {} }`.
  - `useGiftSelection()` → `{ isAvailable: ComputedRef<boolean> /* giftBoxes.length > 0 */, selectedBoxes: ComputedRef<Array<{ box: ContentGiftBox; quantity: number; total: number }>>, total: ComputedRef<number>, hasBoxes: ComputedRef<boolean> }` — ne garde que les ids présents dans `giftBoxes`.

Chargement du brouillon :
- `step` numérique ancien : `2` → `"details"`, `3` → `"review"` (si `details`), sinon `"cart"`.
- `gift` relu : quantités entières 1–48 sur des ids connus ; `comment` ≤ 500 ; si aucune boîte n'est configurée, `enabled = false`.
- Si `step` est `"details"`/`"review"`, `gift.enabled` et aucune boîte connue sélectionnée → `step = "gift"`.

- [ ] **Step 1: Écrire les tests** — adapter les deux tests existants aux nouveaux identifiants ; `it("migre une étape numérique d'un ancien brouillon")` (localStorage `{ details: {...}, step: 3 }` puis rechargement du module via `vi.resetModules()` → `step === "review"`) ; `it("efface boîtes et commentaire quand le cadeau est décoché")` ; `it("ignore une boîte inconnue au chargement")` ; `it("revient à l'étape cadeau si aucune boîte n'est choisie")`. `useGiftSelection.test.ts` : `it("calcule le total des boîtes choisies")` (2 × boite-noel → 8) ; `it("ignore les ids inconnus")`.
- [ ] **Step 2: Lancer** `pnpm vitest run packages/web/src/composables` — attendu : FAIL.
- [ ] **Step 3: Implémenter.**
- [ ] **Step 4: Relancer** — attendu : PASS.

---

### Task 6: Stepper dynamique, case cadeau et étape « Votre cadeau »

**Files:**
- Modify: `packages/web/src/components/CheckoutStepper.vue`
- Create: `packages/web/src/components/GiftStep.vue` + `.test.ts`
- Create: `packages/web/src/components/GiftBoxCard.vue`
- Modify: `packages/web/src/pages/CheckoutPage.vue` + `.test.ts`

**Interfaces:**
- Consumes: `CheckoutStep`, `useCheckoutDraft` gift API (Task 5), `useGiftSelection` (Task 5), `giftBoxes` (Task 1), `siteContent.giftIntro` (Task 1)
- Produces:
  - `CheckoutStepper` props : `{ steps: Array<{ id: CheckoutStep | "confirmation"; label: string; number: string }>; currentStep: CheckoutStep | "confirmation" }` ; emit `goToStep: [step: CheckoutStep]`. Pastilles : `number` (`"1"`, `"2"`, `"3"`, `"4"`) ou `icon` (icône `Gift` pour l'étape cadeau). Une étape précédente reste cliquable comme aujourd'hui.
  - `GiftStep` props `{ quantities: Record<string, number>; comment?: string }` ; emits `changeQuantity: [boxId: string, quantity: number]`, `changeComment: [comment: string]`, `back: []`, `continue: []`. Affiche « Étape facultative », le titre « Votre cadeau », `siteContent.giftIntro`, une `GiftBoxCard` par boîte, un `<textarea maxlength="500">` libellé « Commentaire » (placeholder « Précisez la répartition des cookies dans les boîtes »), `AppButton` « Retour au panier » et « Continuer » (désactivé si aucune quantité > 0).
  - `GiftBoxCard` props `{ box: ContentGiftBox; quantity: number }` ; emit `change: [quantity: number]`. Photo, nom, description, « Jusqu'à {capacity} cookies », prix via `formatEuro`, `QuantitySelector`.

Comportement de `CheckoutPage` :
- Étape panier : case « Ceci est un cadeau » sous le récapitulatif, visible si `isAvailable && !cart.isGrouped`.
- Liste des étapes : Panier (1), Cadeau (icône `Gift`, si `gift.enabled`), Coordonnées (2), Récapitulatif (3), Confirmation (4). Les en-têtes « Étape X sur 4 » restent pour les étapes existantes.
- « Valider mon panier » → `"gift"` si `gift.enabled`, sinon `"details"`. Retour depuis coordonnées → `"gift"` si `gift.enabled`, sinon `"cart"`.
- `watch(cart.isGrouped)` : si vrai et `gift.enabled`, `setGiftEnabled(false)`.

- [ ] **Step 1: Écrire les tests** — `GiftStep.test.ts` : `it("affiche les boîtes avec capacité et prix")` (« Jusqu'à 12 cookies », « 4,00 € ») ; `it("désactive Continuer sans boîte choisie")` ; `it("émet le commentaire saisi")`. `CheckoutPage.test.ts` : adapter « affiche quatre étapes dans le tunnel » ; `it("ajoute l'étape cadeau quand la case est cochée et la retire quand elle est décochée")` ; `it("valide le panier vers l'étape cadeau quand c'est un cadeau")` ; `it("revient à l'étape cadeau depuis les coordonnées")` ; `it("masque la case cadeau pour une commande groupée et efface le cadeau")`.
- [ ] **Step 2: Lancer** `pnpm vitest run packages/web/src/components/GiftStep.test.ts packages/web/src/pages/CheckoutPage.test.ts` — attendu : FAIL.
- [ ] **Step 3: Implémenter** les composants et la page.
- [ ] **Step 4: Relancer** — attendu : PASS.

---

### Task 7: Récapitulatif et envoi de la commande

**Files:**
- Modify: `packages/web/src/components/OrderReview.vue` + `.test.ts`
- Modify: `packages/web/src/pages/CheckoutPage.vue`

**Interfaces:**
- Consumes: `useGiftSelection().selectedBoxes`, `.total` (Task 5) ; `gift.comment`
- Produces: `OrderReview` prop facultative `gift?: { boxes: Array<{ box: ContentGiftBox; quantity: number; total: number }>; comment?: string }`. `total` reçu = `cart.total + giftSelection.total` (calculé dans `CheckoutPage`).

- [ ] **Step 1: Écrire les tests** — `it("affiche les boîtes et le commentaire cadeau")` ; `it("envoie seulement boxId, quantity et comment")` → corps du `fetch` : `gift: { boxes: [{ boxId: "boite-noel", quantity: 2 }], comment: "Une pour Léa" }`, sans `unitPrice`/`total` ; `it("n'envoie pas de gift sans boîte")` → pas de clé `gift`.
- [ ] **Step 2: Lancer** `pnpm vitest run packages/web/src/components/OrderReview.test.ts` — attendu : FAIL.
- [ ] **Step 3: Implémenter** la section « Emballage cadeau » (boîte, quantité, sous-total, commentaire ou « Aucun commentaire ») sous le récapitulatif des articles, et le payload.
- [ ] **Step 4: Relancer** — attendu : PASS.

---

### Task 8: Vérification complète

- [ ] **Step 1:** `pnpm run typecheck` — attendu : aucune erreur.
- [ ] **Step 2:** `pnpm run test` — attendu : toutes les suites PASS.
- [ ] **Step 3:** `pnpm run build` — attendu : build Vite OK (le chargement de `boxes.yml` est validé au build).
- [ ] **Step 4:** `pnpm run dev`, puis parcourir : cocher cadeau → étape cadeau visible → choisir 2 boîtes + commentaire → coordonnées → récapitulatif (total avec boîtes) ; décocher → étape absente ; passer en commande groupée → case masquée.
- [ ] **Step 5:** Rappeler à l'utilisateur que les 3 boîtes d'exemple partent en production si la branche est mergée telle quelle.
