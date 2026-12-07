import { injector } from "@tsed/di";
import { loadEnvironment } from "./loadEnvironment.js";
import { NodeSiteContentProvider } from "../content/NodeSiteContentProvider.js";
import { NodeDeliveryLocationProvider } from "../content/NodeDeliveryLocationProvider.js";
import { NodeGiftBoxProvider } from "../content/NodeGiftBoxProvider.js";
import { NodeCatalogProvider } from "../content/NodeCatalogProvider.js";
import { GitHubOrderRepository } from "../repositories/GitHubOrderRepository.js";
import { FakeOrderRepository } from "../repositories/FakeOrderRepository.js";
import { FakeMailService } from "../services/FakeMailService.js";
import { GmailMailService } from "../services/GmailMailService.js";
import { CatalogProvider } from "@cookids/domain/catalog/CatalogProvider.js";
import { SiteContentProvider } from "@cookids/domain/content/SiteContentProvider.js";
import { DeliveryLocationProvider } from "@cookids/domain/content/DeliveryLocationProvider.js";
import { GiftBoxProvider } from "@cookids/domain/content/GiftBoxProvider.js";
import { OrderRepository } from "@cookids/domain/repositories/OrderRepository.js";
import { MailService } from "@cookids/domain/mail/MailService.js";
import { loadGitHubBoards } from "./loadGitHubBoards.js";

const githubBoards = await loadGitHubBoards();

injector().settings.set({
  githubBoards,
  envs: loadEnvironment(),
  lazyProviders: true,
  imports: [
    {
      token: CatalogProvider,
      useClass: NodeCatalogProvider
    },
    {
      token: SiteContentProvider,
      useClass: NodeSiteContentProvider
    },
    {
      token: DeliveryLocationProvider,
      useClass: NodeDeliveryLocationProvider
    },
    {
      token: GiftBoxProvider,
      useClass: NodeGiftBoxProvider
    },
    {
      token: OrderRepository,
      useClass: process.env.NODE_ENV === "test" ? FakeOrderRepository : GitHubOrderRepository
    },
    {
      token: MailService,
      useClass: process.env.NODE_ENV === "test" ? FakeMailService : GmailMailService
    }
  ]
});
