import { db } from "../db";
import { exportRequests, licenses, products, users, licenseActivations, activityLogs } from "@shared/schema";
import { eq, and, gte, lte, desc, asc } from "drizzle-orm";
import { nanoid } from "nanoid";
import * as fs from "fs/promises";
import * as path from "path";
import * as csvWriter from "csv-writer";
const createObjectCsvWriter = csvWriter.createObjectCsvWriter;
import { format } from "date-fns";

export interface ExportFilter {
  dateFrom?: Date;
  dateTo?: Date;
  status?: string;
  productId?: string;
  customerEmail?: string;
}

export type ExportFormat = 'csv' | 'json' | 'xlsx';
export type ExportType = 'licenses' | 'products' | 'customers' | 'logs' | 'activations';

export class ExportService {
  private readonly exportsDir = path.join(process.cwd(), 'uploads', 'exports');

  constructor() {
    this.ensureExportsDirectory();
  }

  /**
   * Ensure exports directory exists
   */
  private async ensureExportsDirectory() {
    try {
      await fs.access(this.exportsDir);
    } catch {
      await fs.mkdir(this.exportsDir, { recursive: true });
    }
  }

  /**
   * Create export request
   */
  async createExportRequest(data: {
    userId: string;
    exportType: ExportType;
    format?: ExportFormat;
    filters?: ExportFilter;
  }): Promise<string> {
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    const [request] = await db.insert(exportRequests).values({
      userId: data.userId,
      exportType: data.exportType,
      format: data.format || 'csv',
      filters: data.filters,
      status: 'pending',
      expiresAt
    }).returning();

    // Process export in background (in a real app, this would be queued)
    this.processExport(request.id).catch(error => {
      console.error(`Failed to process export ${request.id}:`, error);
      this.updateExportStatus(request.id, 'failed', error.message);
    });

    return request.id;
  }

  /**
   * Process export request
   */
  private async processExport(requestId: string): Promise<void> {
    await this.updateExportStatus(requestId, 'processing');

    try {
      const [request] = await db.select()
        .from(exportRequests)
        .where(eq(exportRequests.id, requestId));

      if (!request) {
        throw new Error('Export request not found');
      }

      const data = await this.fetchExportData(request.exportType, request.filters);
      const filePath = await this.generateExportFile(request, data);
      const fileStats = await fs.stat(filePath);

      await this.updateExportStatus(
        requestId, 
        'completed', 
        undefined, 
        filePath, 
        fileStats.size, 
        data.length
      );

      // Log export completion
      await db.insert(activityLogs).values({
        action: "data_export_completed",
        description: `Data export completed: ${request.exportType} (${data.length} records)`,
        entityType: "export_request",
        entityId: requestId,
        metadata: { 
          exportType: request.exportType,
          format: request.format,
          recordCount: data.length,
          fileSize: fileStats.size
        }
      });

    } catch (error: any) {
      await this.updateExportStatus(requestId, 'failed', error.message);
      throw error;
    }
  }

  /**
   * Fetch data for export based on type and filters
   */
  private async fetchExportData(exportType: ExportType, filters?: any): Promise<any[]> {
    switch (exportType) {
      case 'licenses':
        return await this.fetchLicensesData(filters);
      case 'products':
        return await this.fetchProductsData(filters);
      case 'customers':
        return await this.fetchCustomersData(filters);
      case 'logs':
        return await this.fetchLogsData(filters);
      case 'activations':
        return await this.fetchActivationsData(filters);
      default:
        throw new Error(`Unsupported export type: ${exportType as string}`);
    }
  }

  /**
   * Fetch licenses data with filters
   */
  private async fetchLicensesData(filters?: ExportFilter): Promise<any[]> {
    let query = db.select({
      id: licenses.id,
      licenseKey: licenses.licenseKey,
      productId: licenses.productId,
      productName: products.name,
      customerEmail: licenses.customerEmail,
      customerName: licenses.customerName,
      isActive: licenses.isActive,
      isRevoked: licenses.isRevoked,
      revokedReason: licenses.revokedReason,
      expiresAt: licenses.expiresAt,
      supportExpiresAt: licenses.supportExpiresAt,
      activationCount: licenses.activationCount,
      maxActivations: licenses.maxActivations,
      renewalUrl: licenses.renewalUrl,
      createdAt: licenses.createdAt
    })
    .from(licenses)
    .leftJoin(products, eq(licenses.productId, products.id));

    // Apply filters
    if (filters?.dateFrom) {
      query = query.where(gte(licenses.createdAt, filters.dateFrom)) as any;
    }
    if (filters?.dateTo) {
      query = query.where(lte(licenses.createdAt, filters.dateTo)) as any;
    }
    if (filters?.productId) {
      query = query.where(eq(licenses.productId, filters.productId)) as any;
    }
    if (filters?.customerEmail) {
      query = query.where(eq(licenses.customerEmail, filters.customerEmail)) as any;
    }

    return await (query as any).orderBy(desc(licenses.createdAt));
  }

  /**
   * Fetch products data
   */
  private async fetchProductsData(filters?: ExportFilter): Promise<any[]> {
    const productsData = await db.select()
      .from(products)
      .orderBy(asc(products.name));

    return productsData.map(product => ({
      id: product.id,
      name: product.name,
      description: product.description,
      version: product.version,
      platform: product.platform,
      iconClass: product.iconClass,
      price: product.price,
      isActive: product.isActive,
      hasLicenseScript: product.hasLicenseScript,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    }));
  }

  /**
   * Fetch customers data (unique from licenses)
   */
  private async fetchCustomersData(filters?: ExportFilter): Promise<any[]> {
    const customersData = await db.select({
      email: licenses.customerEmail,
      name: licenses.customerName,
      totalLicenses: licenses.id,
      activeLicenses: licenses.isActive,
      firstPurchase: licenses.createdAt
    })
    .from(licenses)
    .orderBy(licenses.customerEmail);

    // Group by customer email to get unique customers
    const customerMap = new Map();

    for (const license of customersData) {
      const email = license.email;
      
      if (!customerMap.has(email)) {
        customerMap.set(email, {
          email: email,
          name: license.name,
          totalLicenses: 0,
          activeLicenses: 0,
          firstPurchase: license.firstPurchase
        });
      }

      const customer = customerMap.get(email);
      customer.totalLicenses++;
      if (license.activeLicenses) {
        customer.activeLicenses++;
      }

      // Keep earliest purchase date
      if (license.firstPurchase && (!customer.firstPurchase || license.firstPurchase < customer.firstPurchase)) {
        customer.firstPurchase = license.firstPurchase;
      }
    }

    return Array.from(customerMap.values());
  }

  /**
   * Fetch activity logs data
   */
  private async fetchLogsData(filters?: ExportFilter): Promise<any[]> {
    let query = db.select()
      .from(activityLogs);

    if (filters?.dateFrom) {
      query = query.where(gte(activityLogs.createdAt, filters.dateFrom)) as any;
    }
    if (filters?.dateTo) {
      query = query.where(lte(activityLogs.createdAt, filters.dateTo)) as any;
    }

    return await (query as any).orderBy(desc(activityLogs.createdAt));
  }

  /**
   * Fetch license activations data
   */
  private async fetchActivationsData(filters?: ExportFilter): Promise<any[]> {
    const activationsData = await db.select({
      id: licenseActivations.id,
      licenseId: licenseActivations.licenseId,
      licenseKey: licenses.licenseKey,
      productName: products.name,
      customerEmail: licenses.customerEmail,
      domain: licenseActivations.domain,
      ipAddress: licenseActivations.ipAddress,
      isActive: licenseActivations.isActive,
      activatedAt: licenseActivations.activatedAt,
      deactivatedAt: licenseActivations.deactivatedAt
    })
    .from(licenseActivations)
    .leftJoin(licenses, eq(licenseActivations.licenseId, licenses.id))
    .leftJoin(products, eq(licenses.productId, products.id))
    .orderBy(desc(licenseActivations.activatedAt));

    return activationsData;
  }

  /**
   * Generate export file based on format
   */
  private async generateExportFile(request: any, data: any[]): Promise<string> {
    const timestamp = format(new Date(), 'yyyy-MM-dd-HH-mm-ss');
    const filename = `${request.exportType}-export-${timestamp}.${request.format}`;
    const filePath = path.join(this.exportsDir, filename);

    switch (request.format) {
      case 'csv':
        await this.generateCsvFile(filePath, data);
        break;
      case 'json':
        await this.generateJsonFile(filePath, data);
        break;
      case 'xlsx':
        // For now, fallback to CSV (XLSX would require additional library)
        await this.generateCsvFile(filePath.replace('.xlsx', '.csv'), data);
        break;
      default:
        throw new Error(`Unsupported export format: ${request.format}`);
    }

    return filePath;
  }

  /**
   * Generate CSV file
   */
  private async generateCsvFile(filePath: string, data: any[]): Promise<void> {
    if (!data.length) {
      await fs.writeFile(filePath, 'No data available');
      return;
    }

    const headers = Object.keys(data[0]).map(key => ({ id: key, title: key }));
    const csvWriter = createObjectCsvWriter({
      path: filePath,
      header: headers
    });

    await csvWriter.writeRecords(data);
  }

  /**
   * Generate JSON file
   */
  private async generateJsonFile(filePath: string, data: any[]): Promise<void> {
    const jsonContent = JSON.stringify({
      exportDate: new Date().toISOString(),
      recordCount: data.length,
      data: data
    }, null, 2);

    await fs.writeFile(filePath, jsonContent);
  }

  /**
   * Update export request status
   */
  private async updateExportStatus(
    requestId: string,
    status: string,
    errorMessage?: string,
    filePath?: string,
    fileSize?: number,
    recordCount?: number
  ): Promise<void> {
    const updateData: any = {
      status,
      errorMessage,
      filePath,
      fileSize,
      recordCount
    };

    if (status === 'completed') {
      updateData.completedAt = new Date();
    }

    await db.update(exportRequests)
      .set(updateData)
      .where(eq(exportRequests.id, requestId));
  }

  /**
   * Get export request status
   */
  async getExportStatus(requestId: string) {
    const [request] = await db.select()
      .from(exportRequests)
      .where(eq(exportRequests.id, requestId));

    if (!request) {
      throw new Error('Export request not found');
    }

    return request;
  }

  /**
   * Download export file
   */
  async downloadExport(requestId: string, userId: string) {
    const [request] = await db.select()
      .from(exportRequests)
      .where(and(
        eq(exportRequests.id, requestId),
        eq(exportRequests.userId, userId)
      ));

    if (!request) {
      throw new Error('Export request not found or not authorized');
    }

    if (request.status !== 'completed') {
      throw new Error('Export is not ready for download');
    }

    if (!request.filePath) {
      throw new Error('Export file not found');
    }

    // Check if file has expired
    if (request.expiresAt && new Date() > request.expiresAt) {
      throw new Error('Export download has expired');
    }

    // Check if file exists
    try {
      await fs.access(request.filePath);
    } catch {
      throw new Error('Export file no longer exists');
    }

    return {
      filePath: request.filePath,
      fileName: path.basename(request.filePath),
      contentType: this.getContentType(request.format)
    };
  }

  /**
   * Get content type for format
   */
  private getContentType(format: string): string {
    switch (format) {
      case 'csv':
        return 'text/csv';
      case 'json':
        return 'application/json';
      case 'xlsx':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      default:
        return 'application/octet-stream';
    }
  }

  /**
   * Get user's export requests
   */
  async getUserExports(userId: string, page: number = 1, limit: number = 20) {
    const offset = (page - 1) * limit;

    const requests = await db.select()
      .from(exportRequests)
      .where(eq(exportRequests.userId, userId))
      .orderBy(desc(exportRequests.createdAt))
      .limit(limit)
      .offset(offset);

    return requests;
  }

  /**
   * Clean up expired exports
   */
  async cleanupExpiredExports(): Promise<number> {
    const expired = await db.select()
      .from(exportRequests)
      .where(and(
        eq(exportRequests.status, 'completed'),
        lte(exportRequests.expiresAt, new Date())
      ));

    let cleaned = 0;

    for (const request of expired) {
      try {
        if (request.filePath) {
          await fs.unlink(request.filePath);
        }
        await db.delete(exportRequests).where(eq(exportRequests.id, request.id));
        cleaned++;
      } catch (error) {
        console.error(`Failed to clean up export ${request.id}:`, error);
      }
    }

    return cleaned;
  }
}

export const exportService = new ExportService();