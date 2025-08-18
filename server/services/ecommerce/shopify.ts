import Shopify from 'shopify-api-node';
import { storage } from '../../storage';
import { nanoid } from 'nanoid';
import crypto from 'crypto';
import type { EcommerceIntegration, InsertEcommerceOrder, InsertLicense } from '@shared/schema';

export class ShopifyService {
  private shopify: Shopify | null = null;
  private integration: EcommerceIntegration | null = null;

  async initialize() {
    this.integration = await storage.getEcommerceIntegrationByPlatform('shopify');
    
    if (this.integration?.isEnabled && this.integration.apiKey && this.integration.apiSecret && this.integration.storeUrl) {
      // Extract shop name from store URL
      const shopName = this.integration.storeUrl.replace(/^https?:\/\//, '').replace('.myshopify.com', '');
      
      this.shopify = new Shopify({
        shopName: shopName,
        apiKey: this.integration.apiKey,
        password: this.integration.apiSecret
      });
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.shopify) return false;
    
    try {
      await this.shopify.shop.get();
      return true;
    } catch (error) {
      console.error('Shopify connection test failed:', error);
      return false;
    }
  }

  async syncProducts() {
    if (!this.shopify || !this.integration) return;

    try {
      const products = await this.shopify.product.list({ limit: 250 });

      for (const product of products) {
        // Check if mapping already exists
        const existingMapping = await storage.getProductMappingByExternalId(
          product.id.toString(),
          this.integration.id
        );

        if (!existingMapping) {
          // Create new mapping if no internal product exists with same name
          const internalProducts = await storage.getAllProducts();
          const matchingProduct = internalProducts.find(p => 
            p.name.toLowerCase() === product.title.toLowerCase()
          );

          if (matchingProduct) {
            await storage.createProductMapping({
              productId: matchingProduct.id,
              integrationId: this.integration.id,
              externalProductId: product.id.toString(),
              externalVariantId: product.variants?.[0]?.id?.toString() || null,
              licenseTypeId: null,
              autoGenerateLicense: true
            });
          }
        }
      }

      // Update last sync time
      await storage.updateEcommerceIntegration(this.integration.id, {
        lastSync: new Date()
      });

    } catch (error) {
      console.error('Shopify product sync failed:', error);
      throw error;
    }
  }

  async processWebhook(body: any, signature: string): Promise<void> {
    if (!this.integration) return;

    // Verify webhook signature
    if (this.integration.webhookSecret) {
      const calculatedSignature = crypto
        .createHmac('sha256', this.integration.webhookSecret)
        .update(JSON.stringify(body), 'utf8')
        .digest('base64');
      
      if (calculatedSignature !== signature) {
        throw new Error('Invalid webhook signature');
      }
    }

    // Process based on webhook topic (passed in headers)
    const topic = body._topic || 'unknown';

    switch (topic) {
      case 'orders/paid':
        await this.processOrder(body);
        break;
      case 'orders/refunded':
        await this.processRefund(body);
        break;
    }
  }

  private async processOrder(order: any) {
    if (!this.integration) return;

    try {
      // Check if order already processed
      const existingOrder = await storage.getEcommerceOrderByExternalId(
        order.id.toString(),
        this.integration.id
      );

      if (existingOrder) return;

      const orderData: InsertEcommerceOrder = {
        integrationId: this.integration.id,
        externalOrderId: order.id.toString(),
        externalCustomerId: order.customer?.id?.toString() || null,
        customerEmail: order.email,
        customerName: `${order.billing_address?.first_name || ''} ${order.billing_address?.last_name || ''}`.trim(),
        status: 'completed',
        totalAmount: order.total_price,
        currency: order.currency,
        productIds: [],
        licenseIds: [],
        orderData: order,
        processedAt: new Date()
      };

      const createdOrder = await storage.createEcommerceOrder(orderData);
      const generatedLicenses: string[] = [];

      // Process each line item
      for (const item of order.line_items) {
        const mapping = await storage.getProductMappingByExternalId(
          item.product_id.toString(),
          this.integration.id
        );

        if (mapping && mapping.autoGenerateLicense) {
          // Generate licenses for this product
          for (let i = 0; i < item.quantity; i++) {
            const licenseData: InsertLicense = {
              licenseKey: nanoid(32),
              productId: mapping.productId,
              licenseTypeId: mapping.licenseTypeId || await this.getDefaultLicenseType(),
              customerEmail: order.email,
              customerName: orderData.customerName,
              isActive: true,
              activationCount: 0,
              maxActivations: 1,
              renewalUrl: null
            };

            const license = await storage.createLicense(licenseData);
            generatedLicenses.push(license.id);

            // Log activity
            await storage.createActivityLog({
              action: 'license_generated',
              description: `License generated from Shopify order #${order.id}`,
              entityType: 'license',
              entityId: license.id,
              metadata: { orderId: order.id, platform: 'shopify' }
            });
          }
        }
      }

      // Update order with generated license IDs
      await storage.updateEcommerceOrder(createdOrder.id, {
        licenseIds: generatedLicenses,
        productIds: order.line_items.map((item: any) => item.product_id.toString())
      });

      // Send license email
      await this.sendLicenseEmail(order.email, generatedLicenses);

    } catch (error) {
      console.error('Shopify order processing failed:', error);
      throw error;
    }
  }

  private async processRefund(order: any) {
    if (!this.integration) return;

    try {
      // Find the order and deactivate associated licenses
      const existingOrder = await storage.getEcommerceOrderByExternalId(
        order.id.toString(),
        this.integration.id
      );

      if (existingOrder && existingOrder.licenseIds) {
        const licenseIds = Array.isArray(existingOrder.licenseIds) ? existingOrder.licenseIds : [];
        
        for (const licenseId of licenseIds) {
          await storage.updateLicense(licenseId, { isActive: false });
          
          await storage.createActivityLog({
            action: 'license_deactivated',
            description: `License deactivated due to Shopify refund for order #${order.id}`,
            entityType: 'license',
            entityId: licenseId,
            metadata: { orderId: order.id, platform: 'shopify', reason: 'refund' }
          });
        }

        // Update order status
        await storage.updateEcommerceOrder(existingOrder.id, {
          status: 'refunded'
        });
      }
    } catch (error) {
      console.error('Shopify refund processing failed:', error);
    }
  }

  private async getDefaultLicenseType(): Promise<string> {
    const licenseTypes = await storage.getAllLicenseTypes();
    return licenseTypes[0]?.id || '';
  }

  private async sendLicenseEmail(email: string, licenseIds: string[]) {
    // Email sending logic would be implemented here
    console.log(`Would send license email to ${email} with licenses:`, licenseIds);
  }
}