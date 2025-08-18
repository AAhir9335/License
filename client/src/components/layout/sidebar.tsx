import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { 
  Key, 
  LayoutDashboard, 
  Tag, 
  Package, 
  Users, 
  BarChart3, 
  Mail, 
  Download, 
  Settings,
  ShoppingCart,
  HelpCircle
} from "lucide-react";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard, count: null },
  { name: "Licenses", href: "/licenses", icon: Tag, count: "248" },
  { name: "Products", href: "/products", icon: Package, count: "12" },
  { name: "Customers", href: "/customers", icon: Users, count: "156" },
  { name: "Reports", href: "/reports", icon: BarChart3, count: null },
  { name: "Email Templates", href: "/email-templates", icon: Mail, count: null },
  { name: "Integrations", href: "/integrations", icon: ShoppingCart, count: null },
  { name: "Updates", href: "/updates", icon: Download, count: null },
  { name: "Settings", href: "/settings", icon: Settings, count: null },
];

export default function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 bg-white shadow-lg border-r border-gray-200 flex-shrink-0 flex flex-col">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <Key className="text-white" size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">License Manager</h1>
            <p className="text-sm text-gray-500">v1.0.0</p>
          </div>
        </div>
      </div>
      
      <nav className="p-4 space-y-2 flex-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href;
          
          return (
            <Link key={item.name} href={item.href}>
              <a
                className={cn(
                  "flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-colors",
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-gray-700 hover:bg-gray-100"
                )}
              >
                <Icon size={20} />
                <span>{item.name}</span>
                {item.count && (
                  <span className={cn(
                    "ml-auto px-2 py-1 rounded-full text-xs",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-gray-200 text-gray-700"
                  )}>
                    {item.count}
                  </span>
                )}
              </a>
            </Link>
          );
        })}
      </nav>
      
      <div className="p-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <HelpCircle className="text-blue-600" size={16} />
            <span className="text-sm font-medium text-gray-900">Support</span>
          </div>
          <p className="text-xs text-gray-600 mb-3">Need help with license management?</p>
          <Button 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm"
            size="sm"
          >
            Get Support
          </Button>
        </div>
      </div>
    </div>
  );
}
