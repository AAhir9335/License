import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import Sidebar from "@/components/layout/sidebar";
import Topbar from "@/components/layout/topbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Plus, 
  Search, 
  MoreHorizontal, 
  Download, 
  Upload, 
  Package,
  FileText,
  Clock
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ProductUpdate {
  id: string;
  productName: string;
  version: string;
  previousVersion: string;
  changelog: string;
  fileSize: string;
  downloadCount: number;
  releaseDate: string;
  status: "published" | "draft" | "pending";
}

export default function Updates() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [formData, setFormData] = useState({
    version: "",
    changelog: "",
    file: null as File | null,
  });

  // Mock data - in real app this would come from API
  const updates: ProductUpdate[] = [
    {
      id: "1",
      productName: "WordPress Theme Pro",
      version: "2.1.0",
      previousVersion: "2.0.5",
      changelog: "- Fixed responsive issues on mobile\n- Added new header styles\n- Improved performance",
      fileSize: "2.4 MB",
      downloadCount: 156,
      releaseDate: "2024-12-20",
      status: "published",
    },
    {
      id: "2",
      productName: "Plugin Bundle",
      version: "1.5.2",
      previousVersion: "1.5.1",
      changelog: "- Security patch for XSS vulnerability\n- Bug fixes in admin panel",
      fileSize: "850 KB",
      downloadCount: 89,
      releaseDate: "2024-12-18",
      status: "published",
    },
    {
      id: "3",
      productName: "Mobile App License",
      version: "3.0.0-beta",
      previousVersion: "2.8.1",
      changelog: "- Complete UI redesign\n- New features in beta testing",
      fileSize: "5.2 MB",
      downloadCount: 12,
      releaseDate: "2024-12-22",
      status: "draft",
    },
  ];

  // Mock products - in real app this would come from API
  const products = [
    { id: "1", name: "WordPress Theme Pro" },
    { id: "2", name: "Plugin Bundle" },
    { id: "3", name: "Mobile App License" },
  ];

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

  const filteredUpdates = updates.filter(update =>
    update.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    update.version.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "published":
        return <Badge variant="default" className="bg-green-500">Published</Badge>;
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      case "pending":
        return <Badge variant="outline" className="border-orange-500 text-orange-600">Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleCreateUpdate = () => {
    // TODO: Implement update creation
    toast({
      title: "Feature Coming Soon",
      description: "Update creation will be available soon",
    });
    setIsCreateModalOpen(false);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, file }));
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar title="Updates" subtitle="Manage product updates and versions" />
        
        <main className="flex-1 overflow-y-auto p-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Updates</CardTitle>
                <Download className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{updates.length}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Published</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {updates.filter(u => u.status === "published").length}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Downloads</CardTitle>
                <Download className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {updates.reduce((sum, u) => sum + u.downloadCount, 0)}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {updates.filter(u => u.status === "pending" || u.status === "draft").length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Actions and Search */}
          <div className="flex justify-between items-center mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search updates..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            <Button 
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="mr-2 h-4 w-4" />
              Upload Update
            </Button>
          </div>

          {/* Updates Table */}
          <Card>
            <CardHeader>
              <CardTitle>Product Updates</CardTitle>
            </CardHeader>
            <CardContent>
              {filteredUpdates.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {searchTerm ? "No updates found matching your search." : "No updates uploaded yet."}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Version</TableHead>
                      <TableHead>Changelog</TableHead>
                      <TableHead>File Size</TableHead>
                      <TableHead>Downloads</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Release Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUpdates.map((update) => (
                      <TableRow key={update.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                              <Package className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <div className="font-medium">{update.productName}</div>
                              <div className="text-sm text-gray-500">from {update.previousVersion}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono font-semibold">{update.version}</TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <div className="text-sm text-gray-900 line-clamp-2">
                              {update.changelog.split('\n')[0]}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{update.fileSize}</TableCell>
                        <TableCell>{update.downloadCount}</TableCell>
                        <TableCell>{getStatusBadge(update.status)}</TableCell>
                        <TableCell>{new Date(update.releaseDate).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>View Details</DropdownMenuItem>
                              <DropdownMenuItem>Download File</DropdownMenuItem>
                              <DropdownMenuItem>Edit Update</DropdownMenuItem>
                              <DropdownMenuItem>View Changelog</DropdownMenuItem>
                              {update.status === "draft" && (
                                <DropdownMenuItem>Publish</DropdownMenuItem>
                              )}
                              <DropdownMenuItem className="text-red-600">
                                Delete Update
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Upload Update Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Upload Product Update</DialogTitle>
            <DialogDescription>
              Upload a new version of your product for licensed customers.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="product">Product</Label>
              <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="version">New Version</Label>
              <Input
                id="version"
                value={formData.version}
                onChange={(e) => setFormData(prev => ({ ...prev, version: e.target.value }))}
                placeholder="1.2.0"
              />
            </div>
            
            <div>
              <Label htmlFor="file">Update File</Label>
              <div className="mt-2 border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <div className="text-sm text-gray-600 mb-2">
                  {formData.file ? formData.file.name : "Click to upload or drag and drop"}
                </div>
                <input
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                  accept=".zip,.tar.gz,.rar"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => document.getElementById('file-upload')?.click()}
                >
                  Choose File
                </Button>
              </div>
            </div>
            
            <div>
              <Label htmlFor="changelog">Changelog</Label>
              <Textarea
                id="changelog"
                value={formData.changelog}
                onChange={(e) => setFormData(prev => ({ ...prev, changelog: e.target.value }))}
                placeholder="- Bug fixes&#10;- New features&#10;- Performance improvements"
                rows={6}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateUpdate}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Upload Update
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
