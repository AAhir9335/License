import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
import { Checkbox } from "@/components/ui/checkbox";
import type { Product, LicenseType } from "@shared/schema";
import { insertLicenseSchema } from "@shared/schema";
import { z } from "zod";

interface CreateLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const createLicenseFormSchema = insertLicenseSchema.extend({
  sendEmailNotification: z.boolean().optional(),
});

export default function CreateLicenseModal({ isOpen, onClose, onSuccess }: CreateLicenseModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    productId: "",
    licenseTypeId: "",
    customerEmail: "",
    customerName: "",
    domainRestrictions: "",
    sendEmailNotification: false,
  });

  const { data: products } = useQuery({
    queryKey: ["/api/products"],
    retry: false,
  });

  const { data: licenseTypes } = useQuery({
    queryKey: ["/api/license-types"],
    retry: false,
  });

  const createLicenseMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/licenses", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "License created successfully",
      });
      onSuccess();
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["/api/licenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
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
      toast({
        title: "Error",
        description: "Failed to create license",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      productId: "",
      licenseTypeId: "",
      customerEmail: "",
      customerName: "",
      domainRestrictions: "",
      sendEmailNotification: false,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Basic validation
      if (!formData.productId || !formData.licenseTypeId || !formData.customerEmail) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required fields",
          variant: "destructive",
        });
        return;
      }

      const selectedLicenseType = licenseTypes?.find((lt: LicenseType) => lt.id === formData.licenseTypeId);
      
      const licenseData = {
        productId: formData.productId,
        licenseTypeId: formData.licenseTypeId,
        customerEmail: formData.customerEmail,
        customerName: formData.customerName || null,
        maxActivations: selectedLicenseType?.maxDomains || null,
        expiresAt: selectedLicenseType?.duration 
          ? new Date(Date.now() + selectedLicenseType.duration * 24 * 60 * 60 * 1000).toISOString()
          : null,
        sendEmailNotification: formData.sendEmailNotification,
      };

      createLicenseMutation.mutate(licenseData);
    } catch (error) {
      toast({
        title: "Validation Error",
        description: "Please check your input and try again",
        variant: "destructive",
      });
    }
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New License</DialogTitle>
          <DialogDescription>
            Generate a new license for your digital product.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="product">Product *</Label>
              <Select
                value={formData.productId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, productId: value }))}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products?.map((product: Product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="licenseType">License Type *</Label>
              <Select
                value={formData.licenseTypeId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, licenseTypeId: value }))}
              >
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Select license type" />
                </SelectTrigger>
                <SelectContent>
                  {licenseTypes?.map((type: LicenseType) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name} 
                      {type.maxDomains ? ` (${type.maxDomains} domains)` : " (unlimited)"}
                      {type.duration ? ` - ${type.duration} days` : " - lifetime"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="customerEmail">Customer Email *</Label>
              <Input
                id="customerEmail"
                type="email"
                value={formData.customerEmail}
                onChange={(e) => setFormData(prev => ({ ...prev, customerEmail: e.target.value }))}
                placeholder="customer@example.com"
                className="mt-2"
                required
              />
            </div>
            
            <div>
              <Label htmlFor="customerName">Customer Name</Label>
              <Input
                id="customerName"
                value={formData.customerName}
                onChange={(e) => setFormData(prev => ({ ...prev, customerName: e.target.value }))}
                placeholder="John Doe"
                className="mt-2"
              />
            </div>
          </div>
          
          <div>
            <Label htmlFor="domainRestrictions">Domain Restrictions (Optional)</Label>
            <Textarea
              id="domainRestrictions"
              value={formData.domainRestrictions}
              onChange={(e) => setFormData(prev => ({ ...prev, domainRestrictions: e.target.value }))}
              placeholder="example.com&#10;subdomain.example.com"
              className="mt-2"
              rows={3}
            />
            <p className="text-sm text-gray-500 mt-1">Enter one domain per line. Leave empty for no restrictions.</p>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="sendEmailNotification"
              checked={formData.sendEmailNotification}
              onCheckedChange={(checked) => 
                setFormData(prev => ({ ...prev, sendEmailNotification: !!checked }))
              }
            />
            <Label htmlFor="sendEmailNotification" className="text-sm">
              Send email notification to customer
            </Label>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createLicenseMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {createLicenseMutation.isPending ? "Creating..." : "Create License"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
