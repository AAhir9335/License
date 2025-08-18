import WooCommerceRestApi from '@woocommerce/woocommerce-rest-api';
import { storage } from '../../storage';
import { nanoid } from 'nanoid';
import type { EcommerceIntegration, InsertEcommerceOrder, InsertLicense } from '@shared/schema';

export class WooCommerceService {
  private api: WooCommerceRestApi | null = null;
  private integration: EcommerceIntegration | null = null;

  async initialize() {
    this.integration = await storage.getEcommerceIntegrationByPlatform('woocommerce');
    
    if (this.integration?.isEnabled && this.integration.apiKey && this.integration.apiSecret && this.integration.storeUrl) {
      this.api = new WooCommerceRestApi({
        url: this.integration.storeUrl,
        consumerKey: this.integration.apiKey,
        consumerSecret: this.integration.apiSecret,
        version: 'wc/v3'
      });
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.api) return false;
    
    try {
      await this.api.get('orders', { per_page: 1 });
      return true;
    } catch (error) {
      console.error('WooCommerce connection test failed:', error);
      return false;
    }
  }

  async syncProducts() {
    if (!this.api || !this.integration) return;

    try {
      const response = await this.api.get('products', { per_page: 100 });
      const products = response.data;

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
            p.name.toLowerCase() === product.name.toLowerCase()
          );

          if (matchingProduct) {
            await storage.createProductMapping({
              productId: matchingProduct.id,
              integrationId: this.integration.id,
              externalProductId: product.id.toString(),
              externalVariantId: null,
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
      console.error('WooCommerce product sync failed:', error);
      throw error;
    }
  }

  async processWebhook(body: any, signature: string): Promise<void> {
    if (!this.integration) return;

    // Verify webhook signature if webhook secret is configured
    if (this.integration.webhookSecret) {
      // WooCommerce webhook verification logic would go here
      // This is a simplified version
    }

    const { action, arg } = body;

    switch (action) {
      case 'woocommerce_new_order':
      case 'woocommerce_order_status_completed':
        await this.processOrder(arg);
        break;
      case 'woocommerce_order_status_refunded':
        await this.processRefund(arg);
        break;
    }
  }

  private async processOrder(orderId: string) {
    if (!this.api || !this.integration) return;

    try {
      const orderResponse = await this.api.get(`orders/${orderId}`);
      const order = orderResponse.data;

      if (order.status !== 'completed') return;

      // Check if order already processed
      const existingOrder = await storage.getEcommerceOrderByExternalId(
        order.id.toString(),
        this.integration.id
      );

      if (existingOrder) return;

      const orderData: InsertEcommerceOrder = {
        integrationId: this.integration.id,
        externalOrderId: order.id.toString(),
        externalCustomerId: order.customer_id?.toString() || null,
        customerEmail: order.billing.email,
        customerName: `${order.billing.first_name} ${order.billing.last_name}`,
        status: 'completed',
        totalAmount: order.total,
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
              customerEmail: order.billing.email,
              customerName: `${order.billing.first_name} ${order.billing.last_name}`,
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
              description: `License generated from WooCommerce order #${order.id}`,
              entityType: 'license',
              entityId: license.id,
              metadata: { orderId: order.id, platform: 'woocommerce' }
            });
          }
        }
      }

      // Update order with generated license IDs
      await storage.updateEcommerceOrder(createdOrder.id, {
        licenseIds: generatedLicenses,
        productIds: order.line_items.map((item: any) => item.product_id.toString())
      });

      // Send license email (if email templates are configured)
      await this.sendLicenseEmail(order.billing.email, generatedLicenses);

    } catch (error) {
      console.error('WooCommerce order processing failed:', error);
      throw error;
    }
  }

  private async processRefund(orderId: string) {
    if (!this.integration) return;

    try {
      // Find the order and deactivate associated licenses
      const order = await storage.getEcommerceOrderByExternalId(
        orderId,
        this.integration.id
      );

      if (order && order.licenseIds) {
        const licenseIds = Array.isArray(order.licenseIds) ? order.licenseIds : [];
        
        for (const licenseId of licenseIds) {
          await storage.updateLicense(licenseId, { isActive: false });
          
          await storage.createActivityLog({
            action: 'license_deactivated',
            description: `License deactivated due to WooCommerce refund for order #${orderId}`,
            entityType: 'license',
            entityId: licenseId,
            metadata: { orderId, platform: 'woocommerce', reason: 'refund' }
          });
        }

        // Update order status
        await storage.updateEcommerceOrder(order.id, {
          status: 'refunded'
        });
      }
    } catch (error) {
      console.error('WooCommerce refund processing failed:', error);
    }
  }

  private async getDefaultLicenseType(): Promise<string> {
    const licenseTypes = await storage.getAllLicenseTypes();
    return licenseTypes[0]?.id || '';
  }

  private async sendLicenseEmail(email: string, licenseIds: string[]) {
    // Email sending logic would be implemented here
    // This could use the email template system
    console.log(`Would send license email to ${email} with licenses:`, licenseIds);
  }
}