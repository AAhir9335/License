import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Upload, Download, Calendar, AlertCircle, Package, Plus, FileText } from "lucide-react";
import { format } from "date-fns";

interface Update {
  id: string;
  productId: string;
  version: string;
  changelog: string;
  filePath?: string;
  isRequired: boolean;
  releaseDate: string;
  downloadCount: number;
}

interface Product {
  id: string;
  name: string;
  version?: string;
}

export default function Updates() {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    version: "",
    changelog: "",
    isRequired: false
  });
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch products
  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products"],
  });

  // Fetch updates for selected product
  const { data: updates = [], isLoading: updatesLoading } = useQuery({
    queryKey: ["/api/updates", selectedProduct],
    enabled: !!selectedProduct,
  });

  // Create update mutation
  const createUpdateMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch("/api/updates", {
        method: "POST",
        body: data,
      });

      if (!response.ok) {
        throw new Error("Failed to create update");
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Product update created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/updates"] });
      setIsCreateDialogOpen(false);
      setFormData({ version: "", changelog: "", isRequired: false });
      setUploadFile(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create update",
        variant: "destructive",
      });
    },
  });

  const handleCreateUpdate = () => {
    if (!selectedProduct || !formData.version || !formData.changelog) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const data = new FormData();
    data.append("productId", selectedProduct);
    data.append("version", formData.version);
    data.append("changelog", formData.changelog);
    data.append("isRequired", formData.isRequired.toString());

    if (uploadFile) {
      data.append("updateFile", uploadFile);
    }

    createUpdateMutation.mutate(data);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadFile(file);
    }
  };

  const downloadUpdate = (updateId: string, version: string) => {
    const link = document.createElement('a');
    link.href = `/api/updates/download/${updateId}`;
    link.download = `update-${version}.zip`;
    link.click();
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Product Updates</h1>
          <p className="text-muted-foreground">
            Manage product versions and updates for your customers
          </p>
        </div>
        
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Update
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Product Update</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="product">Product *</Label>
                <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product: Product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="version">Version *</Label>
                <Input
                  id="version"
                  value={formData.version}
                  onChange={(e) => setFormData(prev => ({...prev, version: e.target.value}))}
                  placeholder="e.g., 1.2.0"
                />
              </div>

              <div>
                <Label htmlFor="changelog">Changelog *</Label>
                <Textarea
                  id="changelog"
                  value={formData.changelog}
                  onChange={(e) => setFormData(prev => ({...prev, changelog: e.target.value}))}
                  placeholder="What's new in this version?"
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="updateFile">Update File (Optional)</Label>
                <Input
                  id="updateFile"
                  type="file"
                  onChange={handleFileChange}
                  accept=".zip,.rar,.tar.gz,.exe,.dmg,.deb,.rpm"
                />
                {uploadFile && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Selected: {uploadFile.name} ({Math.round(uploadFile.size / 1024)} KB)
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isRequired"
                  checked={formData.isRequired}
                  onCheckedChange={(checked) => setFormData(prev => ({...prev, isRequired: !!checked}))}
                />
                <Label htmlFor="isRequired">Required Update</Label>
              </div>

              <Button
                onClick={handleCreateUpdate}
                disabled={createUpdateMutation.isPending}
                className="w-full"
              >
                {createUpdateMutation.isPending ? "Creating..." : "Create Update"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Product Selection */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Select Product</CardTitle>
        </CardHeader>
        <CardContent>
          <Select value={selectedProduct} onValueChange={setSelectedProduct}>
            <SelectTrigger className="w-full max-w-md">
              <SelectValue placeholder="Select a product to view updates" />
            </SelectTrigger>
            <SelectContent>
              {products.map((product: Product) => (
                <SelectItem key={product.id} value={product.id}>
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    {product.name}
                    {product.version && (
                      <Badge variant="outline">v{product.version}</Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Updates List */}
      {selectedProduct && (
        <Card>
          <CardHeader>
            <CardTitle>
              Product Updates
              {!updatesLoading && (
                <Badge variant="secondary" className="ml-2">
                  {updates.length} versions
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {updatesLoading ? (
              <div className="text-center py-8">Loading updates...</div>
            ) : updates.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-semibold mb-2">No Updates Yet</p>
                <p className="text-muted-foreground">
                  Create your first update to manage product versions
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {updates.map((update: Update) => (
                  <div
                    key={update.id}
                    className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="font-mono">
                            v{update.version}
                          </Badge>
                          {update.isRequired && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              Required
                            </Badge>
                          )}
                        </div>
                        
                        <div className="space-y-2">
                          <div className="text-sm font-medium">Changelog:</div>
                          <div className="text-sm text-muted-foreground bg-muted p-3 rounded">
                            {update.changelog}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {format(new Date(update.releaseDate), "MMM d, yyyy 'at' h:mm a")}
                          </div>
                          <div className="flex items-center gap-1">
                            <Download className="h-4 w-4" />
                            {update.downloadCount} downloads
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {update.filePath && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => downloadUpdate(update.id, update.version)}
                            className="flex items-center gap-1"
                          >
                            <Download className="h-4 w-4" />
                            Download
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}