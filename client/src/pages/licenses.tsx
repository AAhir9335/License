import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Input } from "@/components/ui/input";
import { Plus, Search, MoreHorizontal, Key, Calendar, Users } from "lucide-react";
import CreateLicenseModal from "@/components/modals/create-license-modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { License, Product, LicenseType } from "@shared/schema";

export default function Licenses() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const { data: licenses, isLoading: licensesLoading, refetch } = useQuery({
    queryKey: ["/api/licenses"],
    retry: false,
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

  const filteredLicenses = licenses?.filter((license: License & { product: Product; licenseType: LicenseType }) =>
    license.licenseKey.toLowerCase().includes(searchTerm.toLowerCase()) ||
    license.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    license.product.name.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const getStatusBadge = (license: License) => {
    if (!license.isActive) {
      return <Badge variant="destructive">Inactive</Badge>;
    }
    if (license.expiresAt && new Date() > new Date(license.expiresAt)) {
      return <Badge variant="destructive">Expired</Badge>;
    }
    if (license.expiresAt && new Date(license.expiresAt).getTime() - new Date().getTime() < 30 * 24 * 60 * 60 * 1000) {
      return <Badge variant="outline" className="border-orange-500 text-orange-600">Expiring Soon</Badge>;
    }
    return <Badge variant="default" className="bg-green-500">Active</Badge>;
  };

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar title="Licenses" subtitle="Manage your software licenses" />
        
        <main className="flex-1 overflow-y-auto p-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Licenses</CardTitle>
                <Key className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{licenses?.length || 0}</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Licenses</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {licenses?.filter((l: License) => l.isActive).length || 0}
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Expiring Soon</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {licenses?.filter((l: License) => 
                    l.expiresAt && 
                    new Date(l.expiresAt).getTime() - new Date().getTime() < 30 * 24 * 60 * 60 * 1000 &&
                    new Date() < new Date(l.expiresAt)
                  ).length || 0}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Actions and Search */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search licenses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
            </div>
            <Button 
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create License
            </Button>
          </div>

          {/* Licenses Table */}
          <Card>
            <CardHeader>
              <CardTitle>Licenses</CardTitle>
            </CardHeader>
            <CardContent>
              {licensesLoading ? (
                <div className="text-center py-8">Loading licenses...</div>
              ) : filteredLicenses.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  {searchTerm ? "No licenses found matching your search." : "No licenses created yet."}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>License Key</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Activations</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLicenses.map((license: License & { product: Product; licenseType: LicenseType }) => (
                      <TableRow key={license.id}>
                        <TableCell className="font-mono text-sm">
                          {license.licenseKey}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                              <i className={`${license.product.iconClass || 'fas fa-box'} text-blue-600 text-sm`}></i>
                            </div>
                            <span>{license.product.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>{license.customerEmail}</TableCell>
                        <TableCell>{license.licenseType.name}</TableCell>
                        <TableCell>{getStatusBadge(license)}</TableCell>
                        <TableCell>
                          {license.expiresAt ? 
                            new Date(license.expiresAt).toLocaleDateString() : 
                            'Never'
                          }
                        </TableCell>
                        <TableCell>
                          {license.activationCount || 0}
                          {license.maxActivations && ` / ${license.maxActivations}`}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>View Details</DropdownMenuItem>
                              <DropdownMenuItem>Edit License</DropdownMenuItem>
                              <DropdownMenuItem>View Activations</DropdownMenuItem>
                              <DropdownMenuItem>Send Email</DropdownMenuItem>
                              <DropdownMenuItem className="text-red-600">
                                Revoke License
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

      <CreateLicenseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          setIsCreateModalOpen(false);
          refetch();
        }}
      />
    </div>
  );
}
