import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Package, BarChart3, Download } from "lucide-react";
import CreateLicenseModal from "@/components/modals/create-license-modal";

export default function QuickActions() {
  const [isCreateLicenseOpen, setIsCreateLicenseOpen] = useState(false);

  const actions = [
    {
      title: "Create New License",
      icon: Plus,
      color: "bg-blue-600 hover:bg-blue-700",
      textColor: "text-white",
      onClick: () => setIsCreateLicenseOpen(true),
    },
    {
      title: "Add Product",
      icon: Package,
      color: "bg-gray-100 hover:bg-gray-200",
      textColor: "text-gray-700",
      onClick: () => window.location.href = "/products",
    },
    {
      title: "View Reports",
      icon: BarChart3,
      color: "bg-gray-100 hover:bg-gray-200",
      textColor: "text-gray-700",
      onClick: () => window.location.href = "/reports",
    },
    {
      title: "Export Data",
      icon: Download,
      color: "bg-gray-100 hover:bg-gray-200",
      textColor: "text-gray-700",
      onClick: () => {
        // TODO: Implement export functionality
        console.log("Export data clicked");
      },
    },
  ];

  return (
    <>
      <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {actions.map((action, index) => {
              const Icon = action.icon;
              return (
                <Button
                  key={index}
                  onClick={action.onClick}
                  className={`w-full ${action.color} ${action.textColor} font-medium transition-colors flex items-center justify-center space-x-2 py-3`}
                >
                  <Icon size={20} />
                  <span>{action.title}</span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <CreateLicenseModal
        isOpen={isCreateLicenseOpen}
        onClose={() => setIsCreateLicenseOpen(false)}
        onSuccess={() => setIsCreateLicenseOpen(false)}
      />
    </>
  );
}
