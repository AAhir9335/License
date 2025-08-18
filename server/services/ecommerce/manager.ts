import { WooCommerceService } from './woocommerce';
import { ShopifyService } from './shopify';
import { StripeService } from './stripe';
import { storage } from '../../storage';

export class EcommerceManager {
  private woocommerce: WooCommerceService;
  private shopify: ShopifyService;
  private stripe: StripeService;

  constructor() {
    this.woocommerce = new WooCommerceService();
    this.shopify = new ShopifyService();
    this.stripe = new StripeService();
  }

  async initialize() {
    await Promise.all([
      this.woocommerce.initialize(),
      this.shopify.initialize(),
      this.stripe.initialize()
    ]);
  }

  async testConnection(platform: string): Promise<boolean> {
    switch (platform.toLowerCase()) {
      case 'woocommerce':
        return await this.woocommerce.testConnection();
      case 'shopify':
        return await this.shopify.testConnection();
      case 'stripe':
        return await this.stripe.testConnection();
      default:
        return false;
    }
  }

  async syncProducts(platform: string): Promise<void> {
    switch (platform.toLowerCase()) {
      case 'woocommerce':
        return await this.woocommerce.syncProducts();
      case 'shopify':
        return await this.shopify.syncProducts();
      case 'stripe':
        return await this.stripe.syncProducts();
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  }

  async processWebhook(platform: string, body: any, signature: string): Promise<void> {
    switch (platform.toLowerCase()) {
      case 'woocommerce':
        return await this.woocommerce.processWebhook(body, signature);
      case 'shopify':
        return await this.shopify.processWebhook(body, signature);
      case 'stripe':
        return await this.stripe.processWebhook(body, signature);
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  }

  async createStripePaymentIntent(amount: number, currency: string = 'usd', productIds: string[] = []) {
    return await this.stripe.createPaymentIntent(amount, currency, productIds);
  }

  async getIntegrationStatus() {
    const integrations = await storage.getAllEcommerceIntegrations();
    const status: Record<string, any> = {};

    for (const integration of integrations) {
      status[integration.platform] = {
        enabled: integration.isEnabled,
        connected: integration.isEnabled ? await this.testConnection(integration.platform) : false,
        lastSync: integration.lastSync,
        name: integration.name
      };
    }

    return status;
  }

  async setupDefaultIntegrations() {
    const existingIntegrations = await storage.getAllEcommerceIntegrations();
    const existingPlatforms = existingIntegrations.map(i => i.platform);

    const defaultIntegrations = [
      {
        name: 'WooCommerce',
        platform: 'woocommerce',
        isEnabled: false,
        testMode: true
      },
      {
        name: 'Shopify',
        platform: 'shopify',
        isEnabled: false,
        testMode: true
      },
      {
        name: 'Stripe',
        platform: 'stripe',
        isEnabled: false,
        testMode: true
      }
    ];

    for (const integration of defaultIntegrations) {
      if (!existingPlatforms.includes(integration.platform)) {
        await storage.createEcommerceIntegration(integration);
      }
    }
  }
}

export const ecommerceManager = new EcommerceManager();