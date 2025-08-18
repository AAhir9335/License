import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, AlertCircle, XCircle } from "lucide-react";

export default function SystemHealth() {
  const healthItems = [
    {
      name: "API Status",
      status: "online",
      icon: CheckCircle,
      color: "text-green-600",
    },
    {
      name: "Database",
      status: "connected",
      icon: CheckCircle,
      color: "text-green-600",
    },
    {
      name: "Email Service",
      status: "limited",
      icon: AlertCircle,
      color: "text-orange-500",
    },
    {
      name: "License Validation",
      status: "active",
      icon: CheckCircle,
      color: "text-green-600",
    },
  ];

  const getStatusText = (status: string) => {
    switch (status) {
      case "online":
        return "Online";
      case "connected":
        return "Connected";
      case "limited":
        return "Limited";
      case "active":
        return "Active";
      default:
        return "Unknown";
    }
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">System Health</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {healthItems.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Icon size={12} className={item.color} />
                  <span className="text-sm font-medium text-gray-700">{item.name}</span>
                </div>
                <span className={`text-sm font-medium ${item.color}`}>
                  {getStatusText(item.status)}
                </span>
              </div>
            );
          })}

          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center space-x-2 mb-2">
              <AlertCircle className="text-blue-600" size={16} />
              <span className="text-sm font-medium text-gray-900">System Update Available</span>
            </div>
            <p className="text-xs text-gray-600 mb-3">Version 1.1.0 includes security improvements and new features.</p>
            <Button 
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm"
              size="sm"
            >
              Update Now
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
