import { db } from "../db";
import { products, productUpdates, licenses, licenseActivations } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import { nanoid } from "nanoid";
import * as fs from "fs/promises";
import * as path from "path";
import { createReadStream } from "fs";

export interface UpdateInfo {
  version: string;
  changelog: string;
  isRequired: boolean;
  downloadUrl?: string;
  releaseDate: Date;
}

export class UpdateManagerService {
  private readonly updatesDir = path.join(process.cwd(), 'uploads', 'updates');

  constructor() {
    this.ensureUpdatesDirectory();
  }

  /**
   * Ensure updates directory exists
   */
  private async ensureUpdatesDirectory() {
    try {
      await fs.access(this.updatesDir);
    } catch {
      await fs.mkdir(this.updatesDir, { recursive: true });
    }
  }

  /**
   * Create a new product update
   */
  async createUpdate(data: {
    productId: string;
    version: string;
    changelog: string;
    isRequired?: boolean;
    file?: {
      buffer: Buffer;
      originalName: string;
      mimeType: string;
    };
  }): Promise<string> {
    // Validate product exists
    const [product] = await db.select().from(products).where(eq(products.id, data.productId));
    if (!product) {
      throw new Error("Product not found");
    }

    let filePath: string | undefined;

    // Handle file upload if provided
    if (data.file) {
      const fileName = `${data.productId}-v${data.version}-${nanoid(8)}-${data.file.originalName}`;
      filePath = path.join(this.updatesDir, fileName);
      
      await fs.writeFile(filePath, data.file.buffer);
    }

    // Create update record
    const [update] = await db.insert(productUpdates).values({
      productId: data.productId,
      version: data.version,
      changelog: data.changelog,
      filePath: filePath || undefined,
      isRequired: data.isRequired || false,
      releaseDate: new Date(),
      downloadCount: 0
    }).returning();

    // Update product version
    await db.update(products)
      .set({
        version: data.version,
        changelog: data.changelog,
        updatedAt: new Date()
      })
      .where(eq(products.id, data.productId));

    return update.id;
  }

  /**
   * Get latest update for a product
   */
  async getLatestUpdate(productId: string) {
    const [update] = await db.select()
      .from(productUpdates)
      .where(eq(productUpdates.productId, productId))
      .orderBy(desc(productUpdates.releaseDate))
      .limit(1);

    return update;
  }

  /**
   * Get all updates for a product
   */
  async getProductUpdates(productId: string) {
    const updates = await db.select()
      .from(productUpdates)
      .where(eq(productUpdates.productId, productId))
      .orderBy(desc(productUpdates.releaseDate));

    return updates;
  }

  /**
   * Check for updates for a license
   */
  async checkForUpdates(licenseKey: string, currentVersion?: string) {
    // Find license
    const [license] = await db.select()
      .from(licenses)
      .where(eq(licenses.licenseKey, licenseKey));

    if (!license || !license.isActive || license.isRevoked) {
      return {
        success: false,
        message: "Invalid or inactive license",
        code: "INVALID_LICENSE"
      };
    }

    // Check if license is expired
    if (license.expiresAt && new Date() > license.expiresAt) {
      return {
        success: false,
        message: "License has expired",
        code: "EXPIRED_LICENSE"
      };
    }

    // Get product updates
    const updates = await db.select()
      .from(productUpdates)
      .where(eq(productUpdates.productId, license.productId))
      .orderBy(desc(productUpdates.releaseDate));

    if (!updates.length) {
      return {
        success: true,
        hasUpdate: false,
        message: "No updates available"
      };
    }

    const latestUpdate = updates[0];

    // If current version is provided, check if update is needed
    let hasUpdate = true;
    if (currentVersion && this.compareVersions(currentVersion, latestUpdate.version) >= 0) {
      hasUpdate = false;
    }

    const baseUrl = process.env.REPLIT_DEV_DOMAIN || 'https://your-domain.com';

    return {
      success: true,
      hasUpdate,
      currentVersion: currentVersion,
      latestVersion: latestUpdate.version,
      changelog: latestUpdate.changelog,
      isRequired: latestUpdate.isRequired,
      downloadUrl: latestUpdate.filePath ? `${baseUrl}/api/updates/download/${latestUpdate.id}` : undefined,
      releaseDate: latestUpdate.releaseDate
    };
  }

  /**
   * Download update file
   */
  async downloadUpdate(updateId: string, licenseKey?: string) {
    // Get update info
    const [update] = await db.select()
      .from(productUpdates)
      .where(eq(productUpdates.id, updateId));

    if (!update) {
      throw new Error("Update not found");
    }

    // If license key is provided, validate it
    if (licenseKey) {
      const [license] = await db.select()
        .from(licenses)
        .where(and(
          eq(licenses.licenseKey, licenseKey),
          eq(licenses.productId, update.productId),
          eq(licenses.isActive, true)
        ));

      if (!license) {
        throw new Error("Invalid license for this update");
      }

      // Check expiration
      if (license.expiresAt && new Date() > license.expiresAt) {
        throw new Error("License has expired");
      }
    }

    if (!update.filePath) {
      throw new Error("No file available for this update");
    }

    // Check if file exists
    try {
      await fs.access(update.filePath);
    } catch {
      throw new Error("Update file not found");
    }

    // Increment download count
    await db.update(productUpdates)
      .set({
        downloadCount: (update.downloadCount || 0) + 1
      })
      .where(eq(productUpdates.id, updateId));

    return {
      filePath: update.filePath,
      fileName: path.basename(update.filePath),
      version: update.version
    };
  }

  /**
   * Get WordPress update check response
   */
  async getWordPressUpdateInfo(slug: string, version: string, licenseKey?: string) {
    // Find product by slug (assuming slug matches product name or identifier)
    const [product] = await db.select()
      .from(products)
      .where(eq(products.name, slug));

    if (!product) {
      return {
        error: "Plugin not found"
      };
    }

    // If license key is provided, validate it
    if (licenseKey) {
      const [license] = await db.select()
        .from(licenses)
        .where(and(
          eq(licenses.licenseKey, licenseKey),
          eq(licenses.productId, product.id),
          eq(licenses.isActive, true)
        ));

      if (!license || license.isRevoked) {
        return {
          error: "Invalid license"
        };
      }

      // Check expiration
      if (license.expiresAt && new Date() > license.expiresAt) {
        return {
          error: "License expired"
        };
      }
    }

    // Get latest update
    const latestUpdate = await this.getLatestUpdate(product.id);

    if (!latestUpdate) {
      return {
        error: "No updates available"
      };
    }

    // Check if update is needed
    if (this.compareVersions(version, latestUpdate.version) >= 0) {
      return {
        error: "No update needed"
      };
    }

    const baseUrl = process.env.REPLIT_DEV_DOMAIN || 'https://your-domain.com';

    // WordPress update API response format
    return {
      new_version: latestUpdate.version,
      stable_version: latestUpdate.version,
      package: `${baseUrl}/api/updates/download/${latestUpdate.id}?license=${licenseKey}`,
      details_url: `${baseUrl}/products/${product.id}`,
      sections: {
        changelog: latestUpdate.changelog,
        description: product.description || ""
      },
      banners: {},
      icons: {},
      tested: "6.4",
      requires_php: "7.4",
      requires: "5.0"
    };
  }

  /**
   * Compare version strings
   */
  private compareVersions(version1: string, version2: string): number {
    const v1Parts = version1.split('.').map(Number);
    const v2Parts = version2.split('.').map(Number);

    const maxLength = Math.max(v1Parts.length, v2Parts.length);

    for (let i = 0; i < maxLength; i++) {
      const v1Part = v1Parts[i] || 0;
      const v2Part = v2Parts[i] || 0;

      if (v1Part < v2Part) return -1;
      if (v1Part > v2Part) return 1;
    }

    return 0;
  }

  /**
   * Delete update and its file
   */
  async deleteUpdate(updateId: string): Promise<void> {
    const [update] = await db.select()
      .from(productUpdates)
      .where(eq(productUpdates.id, updateId));

    if (!update) {
      throw new Error("Update not found");
    }

    // Delete file if exists
    if (update.filePath) {
      try {
        await fs.unlink(update.filePath);
      } catch (error) {
        // File might not exist, continue with database deletion
        console.warn(`Failed to delete update file: ${update.filePath}`);
      }
    }

    // Delete database record
    await db.delete(productUpdates).where(eq(productUpdates.id, updateId));
  }

  /**
   * Get update statistics
   */
  async getUpdateStats(productId: string) {
    const updates = await db.select()
      .from(productUpdates)
      .where(eq(productUpdates.productId, productId));

    const totalDownloads = updates.reduce((sum, update) => sum + (update.downloadCount || 0), 0);

    return {
      totalUpdates: updates.length,
      totalDownloads,
      latestVersion: updates.length > 0 ? updates[0].version : null,
      updates: updates.map(update => ({
        id: update.id,
        version: update.version,
        downloadCount: update.downloadCount,
        releaseDate: update.releaseDate,
        isRequired: update.isRequired
      }))
    };
  }
}

export const updateManagerService = new UpdateManagerService();