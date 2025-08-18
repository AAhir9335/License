import Stripe from 'stripe';
import { storage } from '../../storage';
import { nanoid } from 'nanoid';
import type { EcommerceIntegration, InsertEcommerceOrder, InsertLicense } from '@shared/schema';

export class StripeService {
  private stripe: Stripe | null = null;
  private integration: EcommerceIntegration | null = null;

  async initialize() {
    this.integration = await storage.getEcommerceIntegrationByPlatform('stripe');
    
    if (this.integration?.isEnabled && this.integration.apiSecret) {
      this.stripe = new Stripe(this.integration.apiSecret, {
        apiVersion: '2023-10-16'
      });
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.stripe) return false;
    
    try {
      await this.stripe.accounts.retrieve();
      return true;
    } catch (error) {
      console.error('Stripe connection test failed:', error);
      return false;
    }
  }

  async syncProducts() {
    if (!this.stripe || !this.integration) return;

    try {
      const products = await this.stripe.products.list({ limit: 100 });

      for (const product of products.data) {
        // Check if mapping already exists
        const existingMapping = await storage.getProductMappingByExternalId(
          product.id,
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
              externalProductId: product.id,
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
      console.error('Stripe product sync failed:', error);
      throw error;
    }
  }

  async processWebhook(body: any, signature: string): Promise<void> {
    if (!this.stripe || !this.integration) return;

    // Verify webhook signature
    if (this.integration.webhookSecret) {
      try {
        this.stripe.webhooks.constructEvent(body, signature, this.integration.webhookSecret);
      } catch (error) {
        console.error('Stripe webhook signature verification failed:', error);
        throw new Error('Invalid webhook signature');
      }
    }

    const event = body;

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.processPaymentIntent(event.data.object);
        break;
      case 'charge.dispute.created':
        await this.processDispute(event.data.object);
        break;
      case 'invoice.payment_succeeded':
        await this.processInvoicePayment(event.data.object);
        break;
    }
  }

  private async processPaymentIntent(paymentIntent: Stripe.PaymentIntent) {
    if (!this.integration) return;

    try {
      // Check if order already processed
      const existingOrder = await storage.getEcommerceOrderByExternalId(
        paymentIntent.id,
        this.integration.id
      );

      if (existingOrder) return;

      // Get customer details
      let customerEmail = '';
      let customerName = '';
      
      if (paymentIntent.customer) {
        const customer = await this.stripe!.customers.retrieve(paymentIntent.customer as string);
        if (customer && !customer.deleted) {
          customerEmail = customer.email || '';
          customerName = customer.name || '';
        }
      }

      // Extract product information from metadata
      const productIds = paymentIntent.metadata?.productIds ? JSON.parse(paymentIntent.metadata.productIds) : [];

      const orderData: InsertEcommerceOrder = {
        integrationId: this.integration.id,
        externalOrderId: paymentIntent.id,
        externalCustomerId: paymentIntent.customer as string || null,
        customerEmail,
        customerName,
        status: 'completed',
        totalAmount: (paymentIntent.amount / 100).toString(), // Convert from cents
        currency: paymentIntent.currency.toUpperCase(),
        productIds: productIds,
        licenseIds: [],
        orderData: paymentIntent,
        processedAt: new Date()
      };

      const createdOrder = await storage.createEcommerceOrder(orderData);
      const generatedLicenses: string[] = [];

      // Process products if they were included in metadata
      for (const productId of productIds) {
        const mapping = await storage.getProductMappingByExternalId(
          productId,
          this.integration.id
        );

        if (mapping && mapping.autoGenerateLicense) {
          const licenseData: InsertLicense = {
            licenseKey: nanoid(32),
            productId: mapping.productId,
            licenseTypeId: mapping.licenseTypeId || await this.getDefaultLicenseType(),
            customerEmail,
            customerName,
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
            description: `License generated from Stripe payment ${paymentIntent.id}`,
            entityType: 'license',
            entityId: license.id,
            metadata: { paymentIntentId: paymentIntent.id, platform: 'stripe' }
          });
        }
      }

      // Update order with generated license IDs
      await storage.updateEcommerceOrder(createdOrder.id, {
        licenseIds: generatedLicenses
      });

      // Send license email
      if (customerEmail && generatedLicenses.length > 0) {
        await this.sendLicenseEmail(customerEmail, generatedLicenses);
      }

    } catch (error) {
      console.error('Stripe payment processing failed:', error);
      throw error;
    }
  }

  private async processInvoicePayment(invoice: Stripe.Invoice) {
    // Handle subscription payments
    if (!this.integration) return;

    try {
      // Check if this is for a subscription
      if (invoice.subscription) {
        const subscription = await this.stripe!.subscriptions.retrieve(invoice.subscription as string);
        
        // Process subscription items
        for (const item of subscription.items.data) {
          if (item.price.product) {
            const mapping = await storage.getProductMappingByExternalId(
              item.price.product as string,
              this.integration.id
            );

            if (mapping && mapping.autoGenerateLicense) {
              // Generate or extend license based on subscription
              await this.handleSubscriptionLicense(subscription, mapping, invoice);
            }
          }
        }
      }
    } catch (error) {
      console.error('Stripe subscription processing failed:', error);
    }
  }

  private async handleSubscriptionLicense(subscription: Stripe.Subscription, mapping: any, invoice: Stripe.Invoice) {
    // This would handle subscription-based license generation and renewal
    // Implementation would depend on specific business logic
    console.log('Would handle subscription license for:', subscription.id);
  }

  private async processDispute(dispute: Stripe.Dispute) {
    if (!this.integration) return;

    try {
      // Find the order and deactivate associated licenses
      const order = await storage.getEcommerceOrderByExternalId(
        dispute.payment_intent as string,
        this.integration.id
      );

      if (order && order.licenseIds) {
        const licenseIds = Array.isArray(order.licenseIds) ? order.licenseIds : [];
        
        for (const licenseId of licenseIds) {
          await storage.updateLicense(licenseId, { isActive: false });
          
          await storage.createActivityLog({
            action: 'license_deactivated',
            description: `License deactivated due to Stripe dispute ${dispute.id}`,
            entityType: 'license',
            entityId: licenseId,
            metadata: { disputeId: dispute.id, platform: 'stripe', reason: 'dispute' }
          });
        }

        // Update order status
        await storage.updateEcommerceOrder(order.id, {
          status: 'disputed'
        });
      }
    } catch (error) {
      console.error('Stripe dispute processing failed:', error);
    }
  }

  async createPaymentIntent(amount: number, currency: string = 'usd', productIds: string[] = []): Promise<Stripe.PaymentIntent> {
    if (!this.stripe) {
      throw new Error('Stripe not initialized');
    }

    return await this.stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency,
      metadata: {
        productIds: JSON.stringify(productIds)
      }
    });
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