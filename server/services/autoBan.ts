import { db } from "../db";
import { autobanRules, blockedDomains, licenseVerificationLogs, licenses, activityLogs } from "@shared/schema";
import { eq, and, gte, count, desc } from "drizzle-orm";
import { subMinutes } from "date-fns";

export interface AutobanTrigger {
  type: 'failed_attempts' | 'suspicious_activity' | 'too_many_requests' | 'invalid_license_abuse';
  threshold: number;
  timeWindow: number; // minutes
  banDuration: number; // minutes, 0 for permanent
}

export class AutoBanService {
  /**
   * Create a new autoban rule
   */
  async createRule(data: {
    name: string;
    triggerType: string;
    threshold: number;
    timeWindow?: number;
    banDuration?: number;
    isActive?: boolean;
  }): Promise<string> {
    const [rule] = await db.insert(autobanRules).values({
      name: data.name,
      triggerType: data.triggerType,
      threshold: data.threshold,
      timeWindow: data.timeWindow,
      banDuration: data.banDuration,
      isActive: data.isActive !== false
    }).returning();

    await db.insert(activityLogs).values({
      action: "create_autoban_rule",
      description: `Created autoban rule: ${data.name}`,
      entityType: "autoban_rule",
      entityId: rule.id,
      metadata: { rule: data }
    });

    return rule.id;
  }

  /**
   * Check if domain should be auto-banned based on activity
   */
  async checkAndApplyAutoBan(domain: string, licenseId?: string, ipAddress?: string): Promise<boolean> {
    // Get active autoban rules
    const rules = await db.select()
      .from(autobanRules)
      .where(eq(autobanRules.isActive, true));

    let shouldBan = false;
    let banReason = "";
    let banDuration: number | null = null;

    for (const rule of rules) {
      const triggered = await this.checkRuleTrigger(rule, domain, licenseId, ipAddress);
      if (triggered) {
        shouldBan = true;
        banReason = `Auto-banned by rule: ${rule.name}`;
        banDuration = rule.banDuration || null;
        break;
      }
    }

    if (shouldBan) {
      await this.banDomain(domain, banReason, banDuration);
      
      // Log the auto-ban
      await db.insert(activityLogs).values({
        action: "auto_ban_domain",
        description: `Domain ${domain} was auto-banned: ${banReason}`,
        entityType: "domain",
        entityId: domain,
        metadata: { 
          domain, 
          reason: banReason, 
          banDuration,
          licenseId,
          ipAddress
        }
      });

      return true;
    }

    return false;
  }

  /**
   * Check if a specific rule should trigger for a domain
   */
  private async checkRuleTrigger(
    rule: any, 
    domain: string, 
    licenseId?: string, 
    ipAddress?: string
  ): Promise<boolean> {
    const timeWindow = rule.timeWindow || 60; // Default 1 hour
    const cutoffTime = subMinutes(new Date(), timeWindow);

    switch (rule.triggerType) {
      case 'failed_attempts':
        return await this.checkFailedAttempts(domain, rule.threshold, cutoffTime);
      
      case 'suspicious_activity':
        return await this.checkSuspiciousActivity(domain, licenseId, rule.threshold, cutoffTime);
      
      case 'too_many_requests':
        return await this.checkTooManyRequests(domain, rule.threshold, cutoffTime);
      
      case 'invalid_license_abuse':
        return await this.checkInvalidLicenseAbuse(domain, rule.threshold, cutoffTime);
      
      default:
        return false;
    }
  }

  /**
   * Check failed authentication attempts
   */
  private async checkFailedAttempts(domain: string, threshold: number, cutoffTime: Date): Promise<boolean> {
    const [result] = await db.select({ count: count() })
      .from(licenseVerificationLogs)
      .where(and(
        eq(licenseVerificationLogs.domain, domain),
        eq(licenseVerificationLogs.success, false),
        gte(licenseVerificationLogs.createdAt, cutoffTime)
      ));

    return (result?.count || 0) >= threshold;
  }

  /**
   * Check for suspicious activity patterns
   */
  private async checkSuspiciousActivity(
    domain: string, 
    licenseId: string | undefined, 
    threshold: number, 
    cutoffTime: Date
  ): Promise<boolean> {
    if (!licenseId) return false;

    // Check if same license is being used from too many different domains
    const [result] = await db.select({ count: count() })
      .from(licenseVerificationLogs)
      .where(and(
        eq(licenseVerificationLogs.licenseId, licenseId),
        gte(licenseVerificationLogs.createdAt, cutoffTime)
      ));

    // Get unique domains for this license in the time window
    const uniqueDomains = await db.select({ domain: licenseVerificationLogs.domain })
      .from(licenseVerificationLogs)
      .where(and(
        eq(licenseVerificationLogs.licenseId, licenseId),
        gte(licenseVerificationLogs.createdAt, cutoffTime)
      ));

    const uniqueDomainsCount = new Set(uniqueDomains.map(d => d.domain)).size;

    return uniqueDomainsCount >= threshold;
  }

  /**
   * Check for too many requests in time window
   */
  private async checkTooManyRequests(domain: string, threshold: number, cutoffTime: Date): Promise<boolean> {
    const [result] = await db.select({ count: count() })
      .from(licenseVerificationLogs)
      .where(and(
        eq(licenseVerificationLogs.domain, domain),
        gte(licenseVerificationLogs.createdAt, cutoffTime)
      ));

    return (result?.count || 0) >= threshold;
  }

  /**
   * Check for repeated invalid license usage
   */
  private async checkInvalidLicenseAbuse(domain: string, threshold: number, cutoffTime: Date): Promise<boolean> {
    const [result] = await db.select({ count: count() })
      .from(licenseVerificationLogs)
      .where(and(
        eq(licenseVerificationLogs.domain, domain),
        eq(licenseVerificationLogs.success, false),
        eq(licenseVerificationLogs.action, 'verify'),
        gte(licenseVerificationLogs.createdAt, cutoffTime)
      ));

    return (result?.count || 0) >= threshold;
  }

  /**
   * Ban a domain
   */
  async banDomain(domain: string, reason: string, durationMinutes?: number | null): Promise<void> {
    // Check if domain is already banned
    const [existing] = await db.select()
      .from(blockedDomains)
      .where(eq(blockedDomains.domain, domain));

    if (!existing) {
      await db.insert(blockedDomains).values({
        domain,
        reason,
        blockedAt: new Date()
      });
    }

    // If it's temporary ban, schedule unban (this would need a job queue in production)
    if (durationMinutes && durationMinutes > 0) {
      // For now, we'll store the unban time in the reason
      const unbanTime = new Date(Date.now() + durationMinutes * 60000);
      await db.update(blockedDomains)
        .set({
          reason: `${reason} (Temporary ban until ${unbanTime.toISOString()})`
        })
        .where(eq(blockedDomains.domain, domain));
    }
  }

  /**
   * Unban a domain
   */
  async unbanDomain(domain: string): Promise<void> {
    await db.delete(blockedDomains)
      .where(eq(blockedDomains.domain, domain));

    await db.insert(activityLogs).values({
      action: "unban_domain",
      description: `Domain ${domain} was unbanned`,
      entityType: "domain",
      entityId: domain,
      metadata: { domain }
    });
  }

  /**
   * Check if domain is banned
   */
  async isDomainBanned(domain: string): Promise<{banned: boolean, reason?: string}> {
    const [blocked] = await db.select()
      .from(blockedDomains)
      .where(eq(blockedDomains.domain, domain));

    if (!blocked) {
      return { banned: false };
    }

    // Check if it's a temporary ban that has expired
    if (blocked.reason?.includes('Temporary ban until')) {
      const match = blocked.reason.match(/Temporary ban until ([^)]+)\)/);
      if (match) {
        const unbanTime = new Date(match[1]);
        if (new Date() > unbanTime) {
          // Unban expired temporary ban
          await this.unbanDomain(domain);
          return { banned: false };
        }
      }
    }

    return {
      banned: true,
      reason: blocked.reason || "Domain is banned"
    };
  }

  /**
   * Get all autoban rules
   */
  async getRules() {
    return await db.select()
      .from(autobanRules)
      .orderBy(desc(autobanRules.createdAt));
  }

  /**
   * Update autoban rule
   */
  async updateRule(ruleId: string, data: {
    name?: string;
    triggerType?: string;
    threshold?: number;
    timeWindow?: number;
    banDuration?: number;
    isActive?: boolean;
  }): Promise<void> {
    await db.update(autobanRules)
      .set(data)
      .where(eq(autobanRules.id, ruleId));

    await db.insert(activityLogs).values({
      action: "update_autoban_rule",
      description: `Updated autoban rule: ${ruleId}`,
      entityType: "autoban_rule",
      entityId: ruleId,
      metadata: { updates: data }
    });
  }

  /**
   * Delete autoban rule
   */
  async deleteRule(ruleId: string): Promise<void> {
    await db.delete(autobanRules)
      .where(eq(autobanRules.id, ruleId));

    await db.insert(activityLogs).values({
      action: "delete_autoban_rule",
      description: `Deleted autoban rule: ${ruleId}`,
      entityType: "autoban_rule",
      entityId: ruleId
    });
  }

  /**
   * Get banned domains with pagination
   */
  async getBannedDomains(page: number = 1, limit: number = 50) {
    const offset = (page - 1) * limit;

    const domains = await db.select()
      .from(blockedDomains)
      .orderBy(desc(blockedDomains.blockedAt))
      .limit(limit)
      .offset(offset);

    const [countResult] = await db.select({ count: count() })
      .from(blockedDomains);

    return {
      domains,
      total: countResult?.count || 0,
      page,
      limit,
      totalPages: Math.ceil((countResult?.count || 0) / limit)
    };
  }

  /**
   * Get auto-ban statistics
   */
  async getStats(days: number = 30) {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    // Total banned domains
    const [totalBanned] = await db.select({ count: count() })
      .from(blockedDomains);

    // Recently banned domains
    const [recentlyBanned] = await db.select({ count: count() })
      .from(blockedDomains)
      .where(gte(blockedDomains.blockedAt, cutoffDate));

    // Failed attempts in period
    const [failedAttempts] = await db.select({ count: count() })
      .from(licenseVerificationLogs)
      .where(and(
        eq(licenseVerificationLogs.success, false),
        gte(licenseVerificationLogs.createdAt, cutoffDate)
      ));

    // Active rules
    const [activeRules] = await db.select({ count: count() })
      .from(autobanRules)
      .where(eq(autobanRules.isActive, true));

    return {
      totalBannedDomains: totalBanned?.count || 0,
      recentlyBannedDomains: recentlyBanned?.count || 0,
      failedAttemptsInPeriod: failedAttempts?.count || 0,
      activeRules: activeRules?.count || 0,
      period: `Last ${days} days`
    };
  }
}

export const autoBanService = new AutoBanService();