import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  insertProductSchema,
  insertLicenseTypeSchema,
  insertLicenseSchema,
  insertEmailTemplateSchema,
  insertBlockedDomainSchema,
  insertActivityLogSchema,
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Dashboard stats
  app.get('/api/dashboard/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Products routes
  app.get('/api/products', isAuthenticated, async (req, res) => {
    try {
      const products = await storage.getAllProducts();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ message: "Failed to fetch products" });
    }
  });

  app.get('/api/products/:id', isAuthenticated, async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      console.error("Error fetching product:", error);
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  app.post('/api/products', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(validatedData);
      
      await storage.createActivityLog({
        action: "product_created",
        description: `Product "${product.name}" was created`,
        entityType: "product",
        entityId: product.id,
      });
      
      res.status(201).json(product);
    } catch (error) {
      console.error("Error creating product:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.put('/api/products/:id', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertProductSchema.partial().parse(req.body);
      const product = await storage.updateProduct(req.params.id, validatedData);
      
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      await storage.createActivityLog({
        action: "product_updated",
        description: `Product "${product.name}" was updated`,
        entityType: "product",
        entityId: product.id,
      });
      
      res.json(product);
    } catch (error) {
      console.error("Error updating product:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete('/api/products/:id', isAuthenticated, async (req, res) => {
    try {
      const success = await storage.deleteProduct(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      await storage.createActivityLog({
        action: "product_deleted",
        description: `Product was deleted`,
        entityType: "product",
        entityId: req.params.id,
      });
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  // License types routes
  app.get('/api/license-types', isAuthenticated, async (req, res) => {
    try {
      const licenseTypes = await storage.getAllLicenseTypes();
      res.json(licenseTypes);
    } catch (error) {
      console.error("Error fetching license types:", error);
      res.status(500).json({ message: "Failed to fetch license types" });
    }
  });

  app.post('/api/license-types', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertLicenseTypeSchema.parse(req.body);
      const licenseType = await storage.createLicenseType(validatedData);
      res.status(201).json(licenseType);
    } catch (error) {
      console.error("Error creating license type:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create license type" });
    }
  });

  // Licenses routes
  app.get('/api/licenses', isAuthenticated, async (req, res) => {
    try {
      const licenses = await storage.getAllLicenses();
      res.json(licenses);
    } catch (error) {
      console.error("Error fetching licenses:", error);
      res.status(500).json({ message: "Failed to fetch licenses" });
    }
  });

  app.get('/api/licenses/:id', isAuthenticated, async (req, res) => {
    try {
      const license = await storage.getLicense(req.params.id);
      if (!license) {
        return res.status(404).json({ message: "License not found" });
      }
      res.json(license);
    } catch (error) {
      console.error("Error fetching license:", error);
      res.status(500).json({ message: "Failed to fetch license" });
    }
  });

  const createLicenseSchema = insertLicenseSchema.extend({
    sendEmailNotification: z.boolean().optional(),
  });

  app.post('/api/licenses', isAuthenticated, async (req, res) => {
    try {
      const { sendEmailNotification, ...licenseData } = createLicenseSchema.parse(req.body);
      
      // Generate license key if not provided
      if (!licenseData.licenseKey) {
        licenseData.licenseKey = storage.generateLicenseKey();
      }

      const license = await storage.createLicense(licenseData);
      
      await storage.createActivityLog({
        action: "license_created",
        description: `License ${license.licenseKey} was created for ${license.customerEmail}`,
        entityType: "license",
        entityId: license.id,
      });
      
      // TODO: Send email notification if requested
      
      res.status(201).json(license);
    } catch (error) {
      console.error("Error creating license:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create license" });
    }
  });

  app.put('/api/licenses/:id', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertLicenseSchema.partial().parse(req.body);
      const license = await storage.updateLicense(req.params.id, validatedData);
      
      if (!license) {
        return res.status(404).json({ message: "License not found" });
      }
      
      await storage.createActivityLog({
        action: "license_updated",
        description: `License ${license.licenseKey} was updated`,
        entityType: "license",
        entityId: license.id,
      });
      
      res.json(license);
    } catch (error) {
      console.error("Error updating license:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update license" });
    }
  });

  app.delete('/api/licenses/:id', isAuthenticated, async (req, res) => {
    try {
      const success = await storage.deleteLicense(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "License not found" });
      }
      
      await storage.createActivityLog({
        action: "license_deleted",
        description: `License was deleted`,
        entityType: "license",
        entityId: req.params.id,
      });
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting license:", error);
      res.status(500).json({ message: "Failed to delete license" });
    }
  });

  // License validation endpoint (public API)
  app.post('/api/validate-license', async (req, res) => {
    try {
      const { licenseKey, domain } = z.object({
        licenseKey: z.string(),
        domain: z.string(),
      }).parse(req.body);

      // Check if domain is blocked
      const blockedDomain = await storage.getBlockedDomain(domain);
      if (blockedDomain) {
        return res.status(403).json({ 
          valid: false, 
          message: "Domain is blocked",
          reason: blockedDomain.reason 
        });
      }

      const license = await storage.getLicenseByKey(licenseKey);
      if (!license) {
        return res.status(404).json({ valid: false, message: "License not found" });
      }

      if (!license.isActive) {
        return res.status(403).json({ valid: false, message: "License is inactive" });
      }

      if (license.expiresAt && new Date() > license.expiresAt) {
        return res.status(403).json({ valid: false, message: "License has expired" });
      }

      // Check domain limits
      const activations = await storage.getActivationsByLicense(license.id);
      const activeActivations = activations.filter(a => a.isActive);
      
      if (license.maxActivations && activeActivations.length >= license.maxActivations) {
        const domainActivated = activeActivations.some(a => a.domain === domain);
        if (!domainActivated) {
          return res.status(403).json({ 
            valid: false, 
            message: "Maximum activations reached" 
          });
        }
      }

      // Create activation if not exists
      const existingActivation = activeActivations.find(a => a.domain === domain);
      if (!existingActivation) {
        await storage.createActivation({
          licenseId: license.id,
          domain,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
        });

        await storage.createActivityLog({
          action: "license_activated",
          description: `License ${license.licenseKey} activated on ${domain}`,
          entityType: "license",
          entityId: license.id,
          metadata: { domain, ip: req.ip },
        });
      }

      res.json({ 
        valid: true, 
        license: {
          key: license.licenseKey,
          product: license.product.name,
          expiresAt: license.expiresAt,
        }
      });

    } catch (error) {
      console.error("Error validating license:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to validate license" });
    }
  });

  // License activations routes
  app.get('/api/activations', isAuthenticated, async (req, res) => {
    try {
      const activations = await storage.getAllActivations();
      res.json(activations);
    } catch (error) {
      console.error("Error fetching activations:", error);
      res.status(500).json({ message: "Failed to fetch activations" });
    }
  });

  app.delete('/api/activations/:id', isAuthenticated, async (req, res) => {
    try {
      const success = await storage.deactivateActivation(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Activation not found" });
      }
      
      await storage.createActivityLog({
        action: "activation_revoked",
        description: `License activation was revoked`,
        entityType: "activation",
        entityId: req.params.id,
      });
      
      res.status(204).send();
    } catch (error) {
      console.error("Error deactivating activation:", error);
      res.status(500).json({ message: "Failed to deactivate activation" });
    }
  });

  // Blocked domains routes
  app.get('/api/blocked-domains', isAuthenticated, async (req, res) => {
    try {
      const blockedDomains = await storage.getAllBlockedDomains();
      res.json(blockedDomains);
    } catch (error) {
      console.error("Error fetching blocked domains:", error);
      res.status(500).json({ message: "Failed to fetch blocked domains" });
    }
  });

  app.post('/api/blocked-domains', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertBlockedDomainSchema.parse(req.body);
      const blockedDomain = await storage.createBlockedDomain(validatedData);
      
      await storage.createActivityLog({
        action: "domain_blocked",
        description: `Domain ${blockedDomain.domain} was blocked`,
        entityType: "blocked_domain",
        entityId: blockedDomain.id,
      });
      
      res.status(201).json(blockedDomain);
    } catch (error) {
      console.error("Error blocking domain:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to block domain" });
    }
  });

  app.delete('/api/blocked-domains/:id', isAuthenticated, async (req, res) => {
    try {
      const success = await storage.deleteBlockedDomain(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Blocked domain not found" });
      }
      
      await storage.createActivityLog({
        action: "domain_unblocked",
        description: `Domain was unblocked`,
        entityType: "blocked_domain",
        entityId: req.params.id,
      });
      
      res.status(204).send();
    } catch (error) {
      console.error("Error unblocking domain:", error);
      res.status(500).json({ message: "Failed to unblock domain" });
    }
  });

  // Email templates routes
  app.get('/api/email-templates', isAuthenticated, async (req, res) => {
    try {
      const templates = await storage.getAllEmailTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching email templates:", error);
      res.status(500).json({ message: "Failed to fetch email templates" });
    }
  });

  app.post('/api/email-templates', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertEmailTemplateSchema.parse(req.body);
      const template = await storage.createEmailTemplate(validatedData);
      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating email template:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create email template" });
    }
  });

  app.put('/api/email-templates/:id', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertEmailTemplateSchema.partial().parse(req.body);
      const template = await storage.updateEmailTemplate(req.params.id, validatedData);
      
      if (!template) {
        return res.status(404).json({ message: "Email template not found" });
      }
      
      res.json(template);
    } catch (error) {
      console.error("Error updating email template:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update email template" });
    }
  });

  // Activity logs routes
  app.get('/api/activity-logs', isAuthenticated, async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const logs = await storage.getAllActivityLogs(limit);
      res.json(logs);
    } catch (error) {
      console.error("Error fetching activity logs:", error);
      res.status(500).json({ message: "Failed to fetch activity logs" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
