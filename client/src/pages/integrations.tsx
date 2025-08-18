import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";

// UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// Layout Components
import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";

// Icons
import { Loader2, Settings, RefreshCw, TestTube, ExternalLink, ShoppingCart, CreditCard, Store } from "lucide-react";

interface EcommerceIntegration {
  id: string;
  name: string;
  platform: string;
  isEnabled: boolean;
  apiKey: string | null;
  apiSecret: string | null;
  webhookSecret: string | null;
  storeUrl: string | null;
  testMode: boolean;
  lastSync: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ProductMapping {
  id: string;
  productId: string;
  integrationId: string;
  externalProductId: string;
  externalVariantId: string | null;
  licenseTypeId: string | null;
  autoGenerateLicense: boolean;
  product: {
    id: string;
    name: string;
  };
  integration: {
    id: string;
    name: string;
    platform: string;
  };
}

interface EcommerceOrder {
  id: string;
  externalOrderId: string;
  customerEmail: string;
  customerName: string | null;
  status: string;
  totalAmount: string;
  currency: string;
  processedAt: string | null;
  createdAt: string;
  integration: {
    id: string;
    name: string;
    platform: string;
  };
}

export default function Integrations() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [isIntegrationModalOpen, setIsIntegrationModalOpen] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState<EcommerceIntegration | null>(null);
  const [integrationFormData, setIntegrationFormData] = useState({
    name: "",
    platform: "",
    isEnabled: false,
    apiKey: "",
    apiSecret: "",
    webhookSecret: "",
    storeUrl: "",
    testMode: true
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

  // Fetch integrations
  const { data: integrations = [], isLoading: integrationsLoading } = useQuery({
    queryKey: ["/api/ecommerce/integrations"],
    enabled: isAuthenticated,
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
      }
    }
  });

  // Fetch product mappings
  const { data: productMappings = [], isLoading: mappingsLoading } = useQuery({
    queryKey: ["/api/ecommerce/product-mappings"],
    enabled: isAuthenticated
  });

  // Fetch orders
  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["/api/ecommerce/orders"],
    enabled: isAuthenticated
  });

  // Create/Update integration mutation
  const integrationMutation = useMutation({
    mutationFn: async (data: any) => {
      const method = editingIntegration ? "PUT" : "POST";
      const url = editingIntegration 
        ? `/api/ecommerce/integrations/${editingIntegration.id}`
        : "/api/ecommerce/integrations";
      return await apiRequest(method, url, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/integrations"] });
      setIsIntegrationModalOpen(false);
      setEditingIntegration(null);
      resetForm();
      toast({
        title: "Success",
        description: `Integration ${editingIntegration ? 'updated' : 'created'} successfully`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save integration",
        variant: "destructive",
      });
    }
  });

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async (integrationId: string) => {
      const response = await apiRequest("POST", `/api/ecommerce/integrations/${integrationId}/test`);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: data.connected ? "Connection successful" : "Connection failed",
        description: data.connected 
          ? "Integration is properly configured and connected."
          : "Please check your configuration settings.",
        variant: data.connected ? "default" : "destructive",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Connection test failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  // Sync products mutation
  const syncProductsMutation = useMutation({
    mutationFn: async (integrationId: string) => {
      return await apiRequest("POST", `/api/ecommerce/integrations/${integrationId}/sync`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/product-mappings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/ecommerce/integrations"] });
      toast({
        title: "Success",
        description: "Products synced successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Sync failed",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const resetForm = () => {
    setIntegrationFormData({
      name: "",
      platform: "",
      isEnabled: false,
      apiKey: "",
      apiSecret: "",
      webhookSecret: "",
      storeUrl: "",
      testMode: true
    });
  };

  const handleEditIntegration = (integration: EcommerceIntegration) => {
    setEditingIntegration(integration);
    setIntegrationFormData({
      name: integration.name,
      platform: integration.platform,
      isEnabled: integration.isEnabled,
      apiKey: integration.apiKey || "",
      apiSecret: integration.apiSecret || "",
      webhookSecret: integration.webhookSecret || "",
      storeUrl: integration.storeUrl || "",
      testMode: integration.testMode
    });
    setIsIntegrationModalOpen(true);
  };

  const handleSubmitIntegration = () => {
    integrationMutation.mutate(integrationFormData);
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'woocommerce':
        return <Store className="w-5 h-5" />;
      case 'shopify':
        return <ShoppingCart className="w-5 h-5" />;
      case 'stripe':
        return <CreditCard className="w-5 h-5" />;
      default:
        return <ExternalLink className="w-5 h-5" />;
    }
  };

  const getStatusColor = (isEnabled: boolean) => {
    return isEnabled ? "bg-green-500" : "bg-gray-500";
  };

  if (isLoading || !isAuthenticated) {
    return <div>Loading...</div>;
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar 
          title="E-commerce Integrations" 
          subtitle="Connect your store platforms and manage product mappings" 
        />
        
        <main className="flex-1 overflow-y-auto p-6">
          <Tabs defaultValue="integrations" className="space-y-6">
            <TabsList>
              <TabsTrigger value="integrations">Integrations</TabsTrigger>
              <TabsTrigger value="mappings">Product Mappings</TabsTrigger>
              <TabsTrigger value="orders">Orders</TabsTrigger>
            </TabsList>

            <TabsContent value="integrations">
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-lg font-medium">Integration Platforms</h3>
                    <p className="text-sm text-gray-500">
                      Configure your e-commerce platform connections
                    </p>
                  </div>
                  <Dialog open={isIntegrationModalOpen} onOpenChange={setIsIntegrationModalOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={() => { resetForm(); setEditingIntegration(null); }}>
                        Add Integration
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>
                          {editingIntegration ? 'Edit' : 'Add'} Integration
                        </DialogTitle>
                        <DialogDescription>
                          Configure your e-commerce platform connection
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="name">Name</Label>
                            <Input
                              id="name"
                              value={integrationFormData.name}
                              onChange={(e) => setIntegrationFormData(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="My Store"
                            />
                          </div>
                          <div>
                            <Label htmlFor="platform">Platform</Label>
                            <Select
                              value={integrationFormData.platform}
                              onValueChange={(value) => setIntegrationFormData(prev => ({ ...prev, platform: value }))}
                              disabled={!!editingIntegration}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select platform" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="woocommerce">WooCommerce</SelectItem>
                                <SelectItem value="shopify">Shopify</SelectItem>
                                <SelectItem value="stripe">Stripe</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {(integrationFormData.platform === 'woocommerce' || integrationFormData.platform === 'shopify') && (
                          <div>
                            <Label htmlFor="storeUrl">Store URL</Label>
                            <Input
                              id="storeUrl"
                              value={integrationFormData.storeUrl}
                              onChange={(e) => setIntegrationFormData(prev => ({ ...prev, storeUrl: e.target.value }))}
                              placeholder="https://yourstore.com"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="apiKey">API Key</Label>
                            <Input
                              id="apiKey"
                              type="password"
                              value={integrationFormData.apiKey}
                              onChange={(e) => setIntegrationFormData(prev => ({ ...prev, apiKey: e.target.value }))}
                              placeholder="Enter API key"
                            />
                          </div>
                          <div>
                            <Label htmlFor="apiSecret">API Secret</Label>
                            <Input
                              id="apiSecret"
                              type="password"
                              value={integrationFormData.apiSecret}
                              onChange={(e) => setIntegrationFormData(prev => ({ ...prev, apiSecret: e.target.value }))}
                              placeholder="Enter API secret"
                            />
                          </div>
                        </div>

                        <div>
                          <Label htmlFor="webhookSecret">Webhook Secret</Label>
                          <Input
                            id="webhookSecret"
                            type="password"
                            value={integrationFormData.webhookSecret}
                            onChange={(e) => setIntegrationFormData(prev => ({ ...prev, webhookSecret: e.target.value }))}
                            placeholder="Enter webhook secret"
                          />
                        </div>

                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="enabled"
                              checked={integrationFormData.isEnabled}
                              onCheckedChange={(checked) => setIntegrationFormData(prev => ({ ...prev, isEnabled: checked }))}
                            />
                            <Label htmlFor="enabled">Enabled</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="testMode"
                              checked={integrationFormData.testMode}
                              onCheckedChange={(checked) => setIntegrationFormData(prev => ({ ...prev, testMode: checked }))}
                            />
                            <Label htmlFor="testMode">Test Mode</Label>
                          </div>
                        </div>
                      </div>

                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setIsIntegrationModalOpen(false);
                            setEditingIntegration(null);
                            resetForm();
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleSubmitIntegration}
                          disabled={integrationMutation.isPending}
                        >
                          {integrationMutation.isPending && (
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          )}
                          {editingIntegration ? 'Update' : 'Create'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                {integrationsLoading ? (
                  <div className="flex justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {integrations.map((integration: EcommerceIntegration) => (
                      <Card key={integration.id} className="relative">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <div className="flex items-center space-x-2">
                            {getPlatformIcon(integration.platform)}
                            <CardTitle className="text-lg">{integration.name}</CardTitle>
                          </div>
                          <Badge
                            variant={integration.isEnabled ? "default" : "secondary"}
                            className={`${getStatusColor(integration.isEnabled)} text-white`}
                          >
                            {integration.isEnabled ? 'Active' : 'Inactive'}
                          </Badge>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            <div className="capitalize font-medium">{integration.platform}</div>
                            {integration.lastSync && (
                              <div>Last sync: {new Date(integration.lastSync).toLocaleDateString()}</div>
                            )}
                            <div>Mode: {integration.testMode ? 'Test' : 'Live'}</div>
                          </div>
                          
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditIntegration(integration)}
                            >
                              <Settings className="w-4 h-4 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => testConnectionMutation.mutate(integration.id)}
                              disabled={testConnectionMutation.isPending}
                            >
                              {testConnectionMutation.isPending ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <TestTube className="w-4 h-4 mr-1" />
                              )}
                              Test
                            </Button>
                            {integration.isEnabled && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => syncProductsMutation.mutate(integration.id)}
                                disabled={syncProductsMutation.isPending}
                              >
                                {syncProductsMutation.isPending ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <RefreshCw className="w-4 h-4 mr-1" />
                                )}
                                Sync
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="mappings">
              <Card>
                <CardHeader>
                  <CardTitle>Product Mappings</CardTitle>
                  <CardDescription>
                    View how your products are mapped to e-commerce platforms
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {mappingsLoading ? (
                    <div className="flex justify-center p-8">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Internal Product</TableHead>
                          <TableHead>Platform</TableHead>
                          <TableHead>External ID</TableHead>
                          <TableHead>Auto Generate License</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {productMappings.map((mapping: ProductMapping) => (
                          <TableRow key={mapping.id}>
                            <TableCell className="font-medium">
                              {mapping.product?.name || 'Unknown Product'}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                {getPlatformIcon(mapping.integration?.platform)}
                                <span className="capitalize">{mapping.integration?.platform}</span>
                              </div>
                            </TableCell>
                            <TableCell>{mapping.externalProductId}</TableCell>
                            <TableCell>
                              <Badge variant={mapping.autoGenerateLicense ? "default" : "secondary"}>
                                {mapping.autoGenerateLicense ? 'Yes' : 'No'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="orders">
              <Card>
                <CardHeader>
                  <CardTitle>E-commerce Orders</CardTitle>
                  <CardDescription>
                    Orders processed from integrated platforms
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {ordersLoading ? (
                    <div className="flex justify-center p-8">
                      <Loader2 className="w-6 h-6 animate-spin" />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Order ID</TableHead>
                          <TableHead>Platform</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {orders.map((order: EcommerceOrder) => (
                          <TableRow key={order.id}>
                            <TableCell className="font-medium">
                              {order.externalOrderId}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                {getPlatformIcon(order.integration?.platform)}
                                <span className="capitalize">{order.integration?.platform}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{order.customerName || 'N/A'}</div>
                                <div className="text-sm text-gray-500">{order.customerEmail}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              {order.currency} {order.totalAmount}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  order.status === 'completed' ? 'default' :
                                  order.status === 'refunded' ? 'destructive' :
                                  'secondary'
                                }
                              >
                                {order.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {new Date(order.createdAt).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}