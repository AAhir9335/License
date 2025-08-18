import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { 
  Settings as SettingsIcon, 
  Mail, 
  Shield, 
  Bell, 
  Palette,
  Database,
  Key,
  Globe,
  Save
} from "lucide-react";

export default function Settings() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [settings, setSettings] = useState({
    general: {
      companyName: "License Manager",
      companyEmail: "support@licensemanager.com",
      companyWebsite: "https://licensemanager.com",
      supportUrl: "https://licensemanager.com/support",
      timezone: "UTC",
    },
    email: {
      smtpHost: "",
      smtpPort: "587",
      smtpUsername: "",
      smtpPassword: "",
      fromName: "License Manager",
      fromEmail: "noreply@licensemanager.com",
      enableEmailNotifications: true,
      enableWelcomeEmails: true,
      enableExpirationReminders: true,
    },
    security: {
      enableTwoFactor: false,
      maxLoginAttempts: 5,
      sessionTimeout: 1440, // minutes
      enableDomainValidation: true,
      enableRateLimiting: true,
      autoBlockSuspiciousDomains: true,
      blockAfterFailedAttempts: 3,
    },
    notifications: {
      emailNotifications: true,
      licenseActivations: true,
      licenseExpirations: true,
      domainBlocked: true,
      systemAlerts: true,
      weeklyReports: false,
      monthlyReports: true,
    },
    api: {
      enablePublicApi: true,
      apiRateLimit: 1000,
      requireApiKey: true,
      enableCors: true,
      corsOrigins: "",
    },
  });

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  if (isLoading || !isAuthenticated) {
    return <div>Loading...</div>;
  }

  const handleSaveSettings = (section: string) => {
    // TODO: Implement settings save functionality
    toast({
      title: "Settings Saved",
      description: `${section} settings have been updated successfully.`,
    });
  };

  const updateSetting = (section: keyof typeof settings, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar title="Settings" subtitle="Configure your license management system" />
        
        <main className="flex-1 overflow-y-auto p-6">
          <Tabs defaultValue="general" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="email">Email</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
              <TabsTrigger value="api">API</TabsTrigger>
            </TabsList>

            {/* General Settings */}
            <TabsContent value="general">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <SettingsIcon className="h-5 w-5" />
                    <span>General Settings</span>
                  </CardTitle>
                  <CardDescription>
                    Configure basic information about your organization.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="companyName">Company Name</Label>
                      <Input
                        id="companyName"
                        value={settings.general.companyName}
                        onChange={(e) => updateSetting('general', 'companyName', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="companyEmail">Company Email</Label>
                      <Input
                        id="companyEmail"
                        type="email"
                        value={settings.general.companyEmail}
                        onChange={(e) => updateSetting('general', 'companyEmail', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="companyWebsite">Company Website</Label>
                      <Input
                        id="companyWebsite"
                        value={settings.general.companyWebsite}
                        onChange={(e) => updateSetting('general', 'companyWebsite', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="supportUrl">Support URL</Label>
                      <Input
                        id="supportUrl"
                        value={settings.general.supportUrl}
                        onChange={(e) => updateSetting('general', 'supportUrl', e.target.value)}
                      />
                    </div>
                  </div>

                  <Separator />
                  
                  <div className="flex justify-end">
                    <Button 
                      onClick={() => handleSaveSettings('General')}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Email Settings */}
            <TabsContent value="email">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Mail className="h-5 w-5" />
                    <span>Email Configuration</span>
                  </CardTitle>
                  <CardDescription>
                    Configure SMTP settings and email preferences.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="smtpHost">SMTP Host</Label>
                      <Input
                        id="smtpHost"
                        value={settings.email.smtpHost}
                        onChange={(e) => updateSetting('email', 'smtpHost', e.target.value)}
                        placeholder="smtp.gmail.com"
                      />
                    </div>
                    <div>
                      <Label htmlFor="smtpPort">SMTP Port</Label>
                      <Input
                        id="smtpPort"
                        value={settings.email.smtpPort}
                        onChange={(e) => updateSetting('email', 'smtpPort', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="smtpUsername">SMTP Username</Label>
                      <Input
                        id="smtpUsername"
                        value={settings.email.smtpUsername}
                        onChange={(e) => updateSetting('email', 'smtpUsername', e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="smtpPassword">SMTP Password</Label>
                      <Input
                        id="smtpPassword"
                        type="password"
                        value={settings.email.smtpPassword}
                        onChange={(e) => updateSetting('email', 'smtpPassword', e.target.value)}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h4 className="font-medium">Email Preferences</h4>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Email Notifications</Label>
                        <div className="text-sm text-gray-500">
                          Enable automated email notifications
                        </div>
                      </div>
                      <Switch
                        checked={settings.email.enableEmailNotifications}
                        onCheckedChange={(checked) => updateSetting('email', 'enableEmailNotifications', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Welcome Emails</Label>
                        <div className="text-sm text-gray-500">
                          Send welcome emails to new customers
                        </div>
                      </div>
                      <Switch
                        checked={settings.email.enableWelcomeEmails}
                        onCheckedChange={(checked) => updateSetting('email', 'enableWelcomeEmails', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Expiration Reminders</Label>
                        <div className="text-sm text-gray-500">
                          Send reminders before license expiration
                        </div>
                      </div>
                      <Switch
                        checked={settings.email.enableExpirationReminders}
                        onCheckedChange={(checked) => updateSetting('email', 'enableExpirationReminders', checked)}
                      />
                    </div>
                  </div>

                  <Separator />
                  
                  <div className="flex justify-end">
                    <Button 
                      onClick={() => handleSaveSettings('Email')}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Settings */}
            <TabsContent value="security">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Shield className="h-5 w-5" />
                    <span>Security Settings</span>
                  </CardTitle>
                  <CardDescription>
                    Configure security policies and access controls.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Two-Factor Authentication</Label>
                        <div className="text-sm text-gray-500">
                          Require 2FA for admin access
                        </div>
                      </div>
                      <Switch
                        checked={settings.security.enableTwoFactor}
                        onCheckedChange={(checked) => updateSetting('security', 'enableTwoFactor', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Domain Validation</Label>
                        <div className="text-sm text-gray-500">
                          Validate domains during license activation
                        </div>
                      </div>
                      <Switch
                        checked={settings.security.enableDomainValidation}
                        onCheckedChange={(checked) => updateSetting('security', 'enableDomainValidation', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Auto-block Suspicious Domains</Label>
                        <div className="text-sm text-gray-500">
                          Automatically block domains with suspicious activity
                        </div>
                      </div>
                      <Switch
                        checked={settings.security.autoBlockSuspiciousDomains}
                        onCheckedChange={(checked) => updateSetting('security', 'autoBlockSuspiciousDomains', checked)}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="maxLoginAttempts">Max Login Attempts</Label>
                      <Input
                        id="maxLoginAttempts"
                        type="number"
                        value={settings.security.maxLoginAttempts}
                        onChange={(e) => updateSetting('security', 'maxLoginAttempts', parseInt(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="blockAfterFailedAttempts">Block After Failed Attempts</Label>
                      <Input
                        id="blockAfterFailedAttempts"
                        type="number"
                        value={settings.security.blockAfterFailedAttempts}
                        onChange={(e) => updateSetting('security', 'blockAfterFailedAttempts', parseInt(e.target.value))}
                      />
                    </div>
                  </div>

                  <Separator />
                  
                  <div className="flex justify-end">
                    <Button 
                      onClick={() => handleSaveSettings('Security')}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notifications Settings */}
            <TabsContent value="notifications">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Bell className="h-5 w-5" />
                    <span>Notification Preferences</span>
                  </CardTitle>
                  <CardDescription>
                    Configure which notifications you want to receive.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Email Notifications</Label>
                        <div className="text-sm text-gray-500">
                          Receive notifications via email
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.emailNotifications}
                        onCheckedChange={(checked) => updateSetting('notifications', 'emailNotifications', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>License Activations</Label>
                        <div className="text-sm text-gray-500">
                          Notify when licenses are activated
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.licenseActivations}
                        onCheckedChange={(checked) => updateSetting('notifications', 'licenseActivations', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>License Expirations</Label>
                        <div className="text-sm text-gray-500">
                          Notify about expiring licenses
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.licenseExpirations}
                        onCheckedChange={(checked) => updateSetting('notifications', 'licenseExpirations', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Domain Blocked</Label>
                        <div className="text-sm text-gray-500">
                          Notify when domains are blocked
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.domainBlocked}
                        onCheckedChange={(checked) => updateSetting('notifications', 'domainBlocked', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>System Alerts</Label>
                        <div className="text-sm text-gray-500">
                          Receive important system notifications
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.systemAlerts}
                        onCheckedChange={(checked) => updateSetting('notifications', 'systemAlerts', checked)}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h4 className="font-medium">Report Frequency</h4>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Weekly Reports</Label>
                        <div className="text-sm text-gray-500">
                          Receive weekly summary reports
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.weeklyReports}
                        onCheckedChange={(checked) => updateSetting('notifications', 'weeklyReports', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Monthly Reports</Label>
                        <div className="text-sm text-gray-500">
                          Receive monthly summary reports
                        </div>
                      </div>
                      <Switch
                        checked={settings.notifications.monthlyReports}
                        onCheckedChange={(checked) => updateSetting('notifications', 'monthlyReports', checked)}
                      />
                    </div>
                  </div>

                  <Separator />
                  
                  <div className="flex justify-end">
                    <Button 
                      onClick={() => handleSaveSettings('Notifications')}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* API Settings */}
            <TabsContent value="api">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Key className="h-5 w-5" />
                    <span>API Configuration</span>
                  </CardTitle>
                  <CardDescription>
                    Configure API access and integration settings.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Enable Public API</Label>
                        <div className="text-sm text-gray-500">
                          Allow external applications to access the API
                        </div>
                      </div>
                      <Switch
                        checked={settings.api.enablePublicApi}
                        onCheckedChange={(checked) => updateSetting('api', 'enablePublicApi', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Require API Key</Label>
                        <div className="text-sm text-gray-500">
                          Require API key for all requests
                        </div>
                      </div>
                      <Switch
                        checked={settings.api.requireApiKey}
                        onCheckedChange={(checked) => updateSetting('api', 'requireApiKey', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Enable CORS</Label>
                        <div className="text-sm text-gray-500">
                          Enable Cross-Origin Resource Sharing
                        </div>
                      </div>
                      <Switch
                        checked={settings.api.enableCors}
                        onCheckedChange={(checked) => updateSetting('api', 'enableCors', checked)}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <Label htmlFor="apiRateLimit">API Rate Limit (requests/hour)</Label>
                      <Input
                        id="apiRateLimit"
                        type="number"
                        value={settings.api.apiRateLimit}
                        onChange={(e) => updateSetting('api', 'apiRateLimit', parseInt(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="corsOrigins">CORS Origins</Label>
                      <Input
                        id="corsOrigins"
                        value={settings.api.corsOrigins}
                        onChange={(e) => updateSetting('api', 'corsOrigins', e.target.value)}
                        placeholder="https://example.com, https://app.example.com"
                      />
                    </div>
                  </div>

                  <Separator />
                  
                  <div className="flex justify-end">
                    <Button 
                      onClick={() => handleSaveSettings('API')}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
