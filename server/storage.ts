import {
  users,
  products,
  licenseTypes,
  licenses,
  licenseActivations,
  blockedDomains,
  emailTemplates,
  activityLogs,
  type User,
  type UpsertUser,
  type Product,
  type InsertProduct,
  type LicenseType,
  type InsertLicenseType,
  type License,
  type InsertLicense,
  type LicenseActivation,
  type InsertLicenseActivation,
  type BlockedDomain,
  type InsertBlockedDomain,
  type EmailTemplate,
  type InsertEmailTemplate,
  type ActivityLog,
  type InsertActivityLog,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, count, and, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Product operations
  getAllProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;

  // License type operations
  getAllLicenseTypes(): Promise<LicenseType[]>;
  getLicenseType(id: string): Promise<LicenseType | undefined>;
  createLicenseType(licenseType: InsertLicenseType): Promise<LicenseType>;
  updateLicenseType(id: string, licenseType: Partial<InsertLicenseType>): Promise<LicenseType | undefined>;
  deleteLicenseType(id: string): Promise<boolean>;

  // License operations
  getAllLicenses(): Promise<(License & { product: Product; licenseType: LicenseType })[]>;
  getLicense(id: string): Promise<(License & { product: Product; licenseType: LicenseType }) | undefined>;
  getLicenseByKey(licenseKey: string): Promise<(License & { product: Product; licenseType: LicenseType }) | undefined>;
  createLicense(license: InsertLicense): Promise<License>;
  updateLicense(id: string, license: Partial<InsertLicense>): Promise<License | undefined>;
  deleteLicense(id: string): Promise<boolean>;
  generateLicenseKey(): string;

  // License activation operations
  getAllActivations(): Promise<(LicenseActivation & { license: License & { product: Product } })[]>;
  getActivationsByLicense(licenseId: string): Promise<LicenseActivation[]>;
  createActivation(activation: InsertLicenseActivation): Promise<LicenseActivation>;
  deactivateActivation(id: string): Promise<boolean>;

  // Blocked domain operations
  getAllBlockedDomains(): Promise<BlockedDomain[]>;
  getBlockedDomain(domain: string): Promise<BlockedDomain | undefined>;
  createBlockedDomain(blockedDomain: InsertBlockedDomain): Promise<BlockedDomain>;
  deleteBlockedDomain(id: string): Promise<boolean>;

  // Email template operations
  getAllEmailTemplates(): Promise<EmailTemplate[]>;
  getEmailTemplate(id: string): Promise<EmailTemplate | undefined>;
  getEmailTemplateByType(templateType: string): Promise<EmailTemplate | undefined>;
  createEmailTemplate(template: InsertEmailTemplate): Promise<EmailTemplate>;
  updateEmailTemplate(id: string, template: Partial<InsertEmailTemplate>): Promise<EmailTemplate | undefined>;
  deleteEmailTemplate(id: string): Promise<boolean>;

  // Activity log operations
  getAllActivityLogs(limit?: number): Promise<ActivityLog[]>;
  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;

  // Dashboard stats
  getDashboardStats(): Promise<{
    activeLicenses: number;
    totalRevenue: number;
    blockedDomains: number;
    expiringSoon: number;
    recentActivity: ActivityLog[];
    topProducts: (Product & { licenseCount: number; revenue: number })[];
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Product operations
  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products).orderBy(desc(products.createdAt));
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined> {
    const [updatedProduct] = await db
      .update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // License type operations
  async getAllLicenseTypes(): Promise<LicenseType[]> {
    return await db.select().from(licenseTypes).orderBy(desc(licenseTypes.createdAt));
  }

  async getLicenseType(id: string): Promise<LicenseType | undefined> {
    const [licenseType] = await db.select().from(licenseTypes).where(eq(licenseTypes.id, id));
    return licenseType;
  }

  async createLicenseType(licenseType: InsertLicenseType): Promise<LicenseType> {
    const [newLicenseType] = await db.insert(licenseTypes).values(licenseType).returning();
    return newLicenseType;
  }

  async updateLicenseType(id: string, licenseType: Partial<InsertLicenseType>): Promise<LicenseType | undefined> {
    const [updatedLicenseType] = await db
      .update(licenseTypes)
      .set(licenseType)
      .where(eq(licenseTypes.id, id))
      .returning();
    return updatedLicenseType;
  }

  async deleteLicenseType(id: string): Promise<boolean> {
    const result = await db.delete(licenseTypes).where(eq(licenseTypes.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // License operations
  async getAllLicenses(): Promise<(License & { product: Product; licenseType: LicenseType })[]> {
    return await db
      .select()
      .from(licenses)
      .leftJoin(products, eq(licenses.productId, products.id))
      .leftJoin(licenseTypes, eq(licenses.licenseTypeId, licenseTypes.id))
      .orderBy(desc(licenses.createdAt))
      .then(rows => 
        rows.map(row => ({
          ...row.licenses,
          product: row.products!,
          licenseType: row.license_types!,
        }))
      );
  }

  async getLicense(id: string): Promise<(License & { product: Product; licenseType: LicenseType }) | undefined> {
    const [result] = await db
      .select()
      .from(licenses)
      .leftJoin(products, eq(licenses.productId, products.id))
      .leftJoin(licenseTypes, eq(licenses.licenseTypeId, licenseTypes.id))
      .where(eq(licenses.id, id));

    if (!result) return undefined;

    return {
      ...result.licenses,
      product: result.products!,
      licenseType: result.license_types!,
    };
  }

  async getLicenseByKey(licenseKey: string): Promise<(License & { product: Product; licenseType: LicenseType }) | undefined> {
    const [result] = await db
      .select()
      .from(licenses)
      .leftJoin(products, eq(licenses.productId, products.id))
      .leftJoin(licenseTypes, eq(licenses.licenseTypeId, licenseTypes.id))
      .where(eq(licenses.licenseKey, licenseKey));

    if (!result) return undefined;

    return {
      ...result.licenses,
      product: result.products!,
      licenseType: result.license_types!,
    };
  }

  async createLicense(license: InsertLicense): Promise<License> {
    const [newLicense] = await db.insert(licenses).values(license).returning();
    return newLicense;
  }

  async updateLicense(id: string, license: Partial<InsertLicense>): Promise<License | undefined> {
    const [updatedLicense] = await db
      .update(licenses)
      .set({ ...license, updatedAt: new Date() })
      .where(eq(licenses.id, id))
      .returning();
    return updatedLicense;
  }

  async deleteLicense(id: string): Promise<boolean> {
    const result = await db.delete(licenses).where(eq(licenses.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  generateLicenseKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    const segments = [];
    for (let i = 0; i < 4; i++) {
      let segment = '';
      for (let j = 0; j < 5; j++) {
        segment += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      segments.push(segment);
    }
    return segments.join('-');
  }

  // License activation operations
  async getAllActivations(): Promise<(LicenseActivation & { license: License & { product: Product } })[]> {
    return await db
      .select()
      .from(licenseActivations)
      .leftJoin(licenses, eq(licenseActivations.licenseId, licenses.id))
      .leftJoin(products, eq(licenses.productId, products.id))
      .orderBy(desc(licenseActivations.activatedAt))
      .then(rows =>
        rows.map(row => ({
          ...row.license_activations,
          license: {
            ...row.licenses!,
            product: row.products!,
          },
        }))
      );
  }

  async getActivationsByLicense(licenseId: string): Promise<LicenseActivation[]> {
    return await db
      .select()
      .from(licenseActivations)
      .where(eq(licenseActivations.licenseId, licenseId))
      .orderBy(desc(licenseActivations.activatedAt));
  }

  async createActivation(activation: InsertLicenseActivation): Promise<LicenseActivation> {
    const [newActivation] = await db.insert(licenseActivations).values(activation).returning();
    return newActivation;
  }

  async deactivateActivation(id: string): Promise<boolean> {
    const [result] = await db
      .update(licenseActivations)
      .set({ isActive: false, deactivatedAt: new Date() })
      .where(eq(licenseActivations.id, id))
      .returning();
    return !!result;
  }

  // Blocked domain operations
  async getAllBlockedDomains(): Promise<BlockedDomain[]> {
    return await db.select().from(blockedDomains).orderBy(desc(blockedDomains.blockedAt));
  }

  async getBlockedDomain(domain: string): Promise<BlockedDomain | undefined> {
    const [blocked] = await db.select().from(blockedDomains).where(eq(blockedDomains.domain, domain));
    return blocked;
  }

  async createBlockedDomain(blockedDomain: InsertBlockedDomain): Promise<BlockedDomain> {
    const [newBlocked] = await db.insert(blockedDomains).values(blockedDomain).returning();
    return newBlocked;
  }

  async deleteBlockedDomain(id: string): Promise<boolean> {
    const result = await db.delete(blockedDomains).where(eq(blockedDomains.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Email template operations
  async getAllEmailTemplates(): Promise<EmailTemplate[]> {
    return await db.select().from(emailTemplates).orderBy(desc(emailTemplates.createdAt));
  }

  async getEmailTemplate(id: string): Promise<EmailTemplate | undefined> {
    const [template] = await db.select().from(emailTemplates).where(eq(emailTemplates.id, id));
    return template;
  }

  async getEmailTemplateByType(templateType: string): Promise<EmailTemplate | undefined> {
    const [template] = await db
      .select()
      .from(emailTemplates)
      .where(and(eq(emailTemplates.templateType, templateType), eq(emailTemplates.isActive, true)));
    return template;
  }

  async createEmailTemplate(template: InsertEmailTemplate): Promise<EmailTemplate> {
    const [newTemplate] = await db.insert(emailTemplates).values(template).returning();
    return newTemplate;
  }

  async updateEmailTemplate(id: string, template: Partial<InsertEmailTemplate>): Promise<EmailTemplate | undefined> {
    const [updatedTemplate] = await db
      .update(emailTemplates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(emailTemplates.id, id))
      .returning();
    return updatedTemplate;
  }

  async deleteEmailTemplate(id: string): Promise<boolean> {
    const result = await db.delete(emailTemplates).where(eq(emailTemplates.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Activity log operations
  async getAllActivityLogs(limit = 50): Promise<ActivityLog[]> {
    return await db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.createdAt))
      .limit(limit);
  }

  async createActivityLog(log: InsertActivityLog): Promise<ActivityLog> {
    const [newLog] = await db.insert(activityLogs).values(log).returning();
    return newLog;
  }

  // Dashboard stats
  async getDashboardStats() {
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const [activeLicensesResult] = await db
      .select({ count: count() })
      .from(licenses)
      .where(eq(licenses.isActive, true));

    const [blockedDomainsResult] = await db
      .select({ count: count() })
      .from(blockedDomains);

    const [expiringSoonResult] = await db
      .select({ count: count() })
      .from(licenses)
      .where(
        and(
          eq(licenses.isActive, true),
          gte(licenses.expiresAt, now.toISOString()),
          lte(licenses.expiresAt, thirtyDaysFromNow.toISOString())
        )
      );

    const recentActivity = await this.getAllActivityLogs(10);

    // Calculate total revenue (simplified - would need actual payment data in real implementation)
    const allLicenses = await db
      .select()
      .from(licenses)
      .leftJoin(licenseTypes, eq(licenses.licenseTypeId, licenseTypes.id));

    const totalRevenue = allLicenses.reduce((sum, row) => {
      const price = row.license_types?.price ? parseFloat(row.license_types.price) : 0;
      return sum + price;
    }, 0);

    // Get top products with license counts
    const topProductsResult = await db
      .select({
        id: products.id,
        name: products.name,
        iconClass: products.iconClass,
        licenseCount: count(licenses.id),
      })
      .from(products)
      .leftJoin(licenses, eq(products.id, licenses.productId))
      .groupBy(products.id, products.name, products.iconClass)
      .orderBy(desc(count(licenses.id)))
      .limit(5);

    const topProducts = topProductsResult.map(product => ({
      ...product,
      revenue: product.licenseCount * 50, // Simplified calculation
    }));

    return {
      activeLicenses: activeLicensesResult.count,
      totalRevenue,
      blockedDomains: blockedDomainsResult.count,
      expiringSoon: expiringSoonResult.count,
      recentActivity,
      topProducts,
    };
  }
}

export const storage = new DatabaseStorage();
