import { sql } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Products table
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  version: varchar("version").notNull().default("1.0.0"),
  platform: varchar("platform").notNull(), // wordpress, php, net, android, joomla, cms, java, etc
  iconClass: varchar("icon_class").default("fas fa-box"),
  menuIcon: varchar("menu_icon"),
  price: decimal("price", { precision: 10, scale: 2 }),
  filePath: varchar("file_path"), // Path to the product file for download
  downloadCount: integer("download_count").default(0),
  isActive: boolean("is_active").default(true),
  hasLicenseScript: boolean("has_license_script").default(false),
  licenseScriptGenerated: boolean("license_script_generated").default(false),
  changelog: text("changelog"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// License types table
export const licenseTypes = pgTable("license_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  maxDomains: integer("max_domains"), // null for unlimited
  verificationThreshold: integer("verification_threshold"), // require verification after X domains
  duration: integer("duration"), // in days, null for lifetime
  supportDuration: integer("support_duration"), // support in days, null for unlimited, 0 for no support
  renewalEnabled: boolean("renewal_enabled").default(false),
  price: decimal("price", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// Licenses table
export const licenses = pgTable("licenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  licenseKey: varchar("license_key").notNull().unique(),
  productId: varchar("product_id").notNull().references(() => products.id),
  licenseTypeId: varchar("license_type_id").notNull().references(() => licenseTypes.id),
  customerEmail: varchar("customer_email").notNull(),
  customerName: varchar("customer_name"),
  isActive: boolean("is_active").default(true),
  isRevoked: boolean("is_revoked").default(false),
  revokedReason: text("revoked_reason"),
  expiresAt: timestamp("expires_at"),
  supportExpiresAt: timestamp("support_expires_at"),
  activationCount: integer("activation_count").default(0),
  maxActivations: integer("max_activations"),
  failedAttempts: integer("failed_attempts").default(0),
  autoBlocked: boolean("auto_blocked").default(false),
  renewalUrl: varchar("renewal_url"),
  lastActivity: timestamp("last_activity"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// License activations table
export const licenseActivations = pgTable("license_activations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  licenseId: varchar("license_id").notNull().references(() => licenses.id),
  domain: varchar("domain").notNull(),
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  isActive: boolean("is_active").default(true),
  activatedAt: timestamp("activated_at").defaultNow(),
  deactivatedAt: timestamp("deactivated_at"),
});

// Blocked domains table
export const blockedDomains = pgTable("blocked_domains", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  domain: varchar("domain").notNull().unique(),
  reason: text("reason"),
  blockedAt: timestamp("blocked_at").defaultNow(),
});

// Email templates table
export const emailTemplates = pgTable("email_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  subject: varchar("subject").notNull(),
  body: text("body").notNull(),
  templateType: varchar("template_type").notNull(), // license_created, license_expired, etc
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Activity logs table
export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  action: varchar("action").notNull(),
  description: text("description").notNull(),
  entityType: varchar("entity_type"), // license, product, user, etc
  entityId: varchar("entity_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// E-commerce integrations table
export const ecommerceIntegrations = pgTable("ecommerce_integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(), // "WooCommerce", "Shopify", "Stripe"
  platform: varchar("platform").notNull(), // "woocommerce", "shopify", "stripe"
  isEnabled: boolean("is_enabled").default(false),
  apiKey: varchar("api_key"),
  apiSecret: varchar("api_secret"),
  webhookSecret: varchar("webhook_secret"),
  storeUrl: varchar("store_url"), // For WooCommerce and Shopify
  testMode: boolean("test_mode").default(true),
  config: jsonb("config"), // Additional platform-specific configuration
  lastSync: timestamp("last_sync"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// E-commerce orders table
export const ecommerceOrders = pgTable("ecommerce_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  integrationId: varchar("integration_id").notNull().references(() => ecommerceIntegrations.id),
  externalOrderId: varchar("external_order_id").notNull(), // Order ID from the e-commerce platform
  externalCustomerId: varchar("external_customer_id"),
  customerEmail: varchar("customer_email").notNull(),
  customerName: varchar("customer_name"),
  status: varchar("status").notNull().default("pending"), // pending, processing, completed, failed, refunded
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  currency: varchar("currency").default("USD"),
  productIds: jsonb("product_ids"), // Array of our product IDs that were purchased
  licenseIds: jsonb("license_ids"), // Array of generated license IDs
  orderData: jsonb("order_data"), // Full order data from the platform
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Product mappings for e-commerce platforms
export const productMappings = pgTable("product_mappings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  integrationId: varchar("integration_id").notNull().references(() => ecommerceIntegrations.id),
  externalProductId: varchar("external_product_id").notNull(), // Product ID on the e-commerce platform
  externalVariantId: varchar("external_variant_id"), // For platforms with product variants
  licenseTypeId: varchar("license_type_id").references(() => licenseTypes.id),
  autoGenerateLicense: boolean("auto_generate_license").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Product updates table
export const productUpdates = pgTable("product_updates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  version: varchar("version").notNull(),
  changelog: text("changelog").notNull(),
  filePath: varchar("file_path"),
  isRequired: boolean("is_required").default(false),
  releaseDate: timestamp("release_date").defaultNow(),
  downloadCount: integer("download_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// License verification logs
export const licenseVerificationLogs = pgTable("license_verification_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  licenseId: varchar("license_id").notNull().references(() => licenses.id),
  domain: varchar("domain").notNull(),
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  action: varchar("action").notNull(), // verify, activate, deactivate, failed_attempt
  success: boolean("success").notNull(),
  errorMessage: text("error_message"),
  requestData: jsonb("request_data"),
  responseData: jsonb("response_data"),
  createdAt: timestamp("created_at").defaultNow(),
});

// License scripts table (generated scripts for products)
export const licenseScripts = pgTable("license_scripts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => products.id),
  platform: varchar("platform").notNull(),
  scriptContent: text("script_content").notNull(),
  integrationCode: text("integration_code"), // Code to integrate into the product
  apiEndpoints: jsonb("api_endpoints"), // Generated API endpoints for verification
  encryptionKey: varchar("encryption_key").notNull(),
  version: varchar("version").default("1.0.0"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Automatic banning rules
export const autobanRules = pgTable("autoban_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  triggerType: varchar("trigger_type").notNull(), // failed_attempts, suspicious_activity, etc
  threshold: integer("threshold").notNull(), // number of attempts before ban
  timeWindow: integer("time_window"), // time window in minutes
  banDuration: integer("ban_duration"), // ban duration in minutes, null for permanent
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Export data requests
export const exportRequests = pgTable("export_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  exportType: varchar("export_type").notNull(), // licenses, products, customers, logs
  format: varchar("format").notNull().default("csv"), // csv, json, xlsx
  filters: jsonb("filters"), // export filters
  status: varchar("status").notNull().default("pending"), // pending, processing, completed, failed
  filePath: varchar("file_path"), // path to the exported file
  fileSize: integer("file_size"), // file size in bytes
  recordCount: integer("record_count"), // number of records exported
  errorMessage: text("error_message"),
  expiresAt: timestamp("expires_at"), // when the download link expires
  createdAt: timestamp("created_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Relations
export const productsRelations = relations(products, ({ many }) => ({
  licenses: many(licenses),
}));

export const licenseTypesRelations = relations(licenseTypes, ({ many }) => ({
  licenses: many(licenses),
}));

export const licensesRelations = relations(licenses, ({ one, many }) => ({
  product: one(products, {
    fields: [licenses.productId],
    references: [products.id],
  }),
  licenseType: one(licenseTypes, {
    fields: [licenses.licenseTypeId],
    references: [licenseTypes.id],
  }),
  activations: many(licenseActivations),
}));

export const licenseActivationsRelations = relations(licenseActivations, ({ one }) => ({
  license: one(licenses, {
    fields: [licenseActivations.licenseId],
    references: [licenses.id],
  }),
}));

export const ecommerceIntegrationsRelations = relations(ecommerceIntegrations, ({ many }) => ({
  orders: many(ecommerceOrders),
  productMappings: many(productMappings),
}));

export const ecommerceOrdersRelations = relations(ecommerceOrders, ({ one }) => ({
  integration: one(ecommerceIntegrations, {
    fields: [ecommerceOrders.integrationId],
    references: [ecommerceIntegrations.id],
  }),
}));

export const productMappingsRelations = relations(productMappings, ({ one }) => ({
  product: one(products, {
    fields: [productMappings.productId],
    references: [products.id],
  }),
  integration: one(ecommerceIntegrations, {
    fields: [productMappings.integrationId],
    references: [ecommerceIntegrations.id],
  }),
  licenseType: one(licenseTypes, {
    fields: [productMappings.licenseTypeId],
    references: [licenseTypes.id],
  }),
}));

export const productUpdatesRelations = relations(productUpdates, ({ one }) => ({
  product: one(products, {
    fields: [productUpdates.productId],
    references: [products.id],
  }),
}));

export const licenseVerificationLogsRelations = relations(licenseVerificationLogs, ({ one }) => ({
  license: one(licenses, {
    fields: [licenseVerificationLogs.licenseId],
    references: [licenses.id],
  }),
}));

export const licenseScriptsRelations = relations(licenseScripts, ({ one }) => ({
  product: one(products, {
    fields: [licenseScripts.productId],
    references: [products.id],
  }),
}));

export const exportRequestsRelations = relations(exportRequests, ({ one }) => ({
  user: one(users, {
    fields: [exportRequests.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLicenseTypeSchema = createInsertSchema(licenseTypes).omit({
  id: true,
  createdAt: true,
});

export const insertLicenseSchema = createInsertSchema(licenses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLicenseActivationSchema = createInsertSchema(licenseActivations).omit({
  id: true,
  activatedAt: true,
});

export const insertBlockedDomainSchema = createInsertSchema(blockedDomains).omit({
  id: true,
  blockedAt: true,
});

export const insertEmailTemplateSchema = createInsertSchema(emailTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertActivityLogSchema = createInsertSchema(activityLogs).omit({
  id: true,
  createdAt: true,
});

export const insertEcommerceIntegrationSchema = createInsertSchema(ecommerceIntegrations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEcommerceOrderSchema = createInsertSchema(ecommerceOrders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductMappingSchema = createInsertSchema(productMappings).omit({
  id: true,
  createdAt: true,
});

export const insertProductUpdateSchema = createInsertSchema(productUpdates).omit({
  id: true,
  createdAt: true,
});

export const insertLicenseVerificationLogSchema = createInsertSchema(licenseVerificationLogs).omit({
  id: true,
  createdAt: true,
});

export const insertLicenseScriptSchema = createInsertSchema(licenseScripts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAutobanRuleSchema = createInsertSchema(autobanRules).omit({
  id: true,
  createdAt: true,
});

export const insertExportRequestSchema = createInsertSchema(exportRequests).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;
export type InsertLicenseType = z.infer<typeof insertLicenseTypeSchema>;
export type LicenseType = typeof licenseTypes.$inferSelect;
export type InsertLicense = z.infer<typeof insertLicenseSchema>;
export type License = typeof licenses.$inferSelect;
export type InsertLicenseActivation = z.infer<typeof insertLicenseActivationSchema>;
export type LicenseActivation = typeof licenseActivations.$inferSelect;
export type InsertBlockedDomain = z.infer<typeof insertBlockedDomainSchema>;
export type BlockedDomain = typeof blockedDomains.$inferSelect;
export type InsertEmailTemplate = z.infer<typeof insertEmailTemplateSchema>;
export type EmailTemplate = typeof emailTemplates.$inferSelect;
export type InsertActivityLog = z.infer<typeof insertActivityLogSchema>;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertEcommerceIntegration = z.infer<typeof insertEcommerceIntegrationSchema>;
export type EcommerceIntegration = typeof ecommerceIntegrations.$inferSelect;
export type InsertEcommerceOrder = z.infer<typeof insertEcommerceOrderSchema>;
export type EcommerceOrder = typeof ecommerceOrders.$inferSelect;
export type InsertProductMapping = z.infer<typeof insertProductMappingSchema>;
export type ProductMapping = typeof productMappings.$inferSelect;
export type InsertProductUpdate = z.infer<typeof insertProductUpdateSchema>;
export type ProductUpdate = typeof productUpdates.$inferSelect;
export type InsertLicenseVerificationLog = z.infer<typeof insertLicenseVerificationLogSchema>;
export type LicenseVerificationLog = typeof licenseVerificationLogs.$inferSelect;
export type InsertLicenseScript = z.infer<typeof insertLicenseScriptSchema>;
export type LicenseScript = typeof licenseScripts.$inferSelect;
export type InsertAutobanRule = z.infer<typeof insertAutobanRuleSchema>;
export type AutobanRule = typeof autobanRules.$inferSelect;
export type InsertExportRequest = z.infer<typeof insertExportRequestSchema>;
export type ExportRequest = typeof exportRequests.$inferSelect;
