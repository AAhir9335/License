import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown } from "lucide-react";

interface TopProduct {
  id: string;
  name: string;
  iconClass?: string;
  licenseCount: number;
  revenue: number;
}

interface TopProductsProps {
  products: TopProduct[];
}

export default function TopProducts({ products }: TopProductsProps) {
  const getGrowthColor = (index: number) => {
    // Simulate growth - in real app this would come from data
    const growthRates = [12, 8, -3, 5, 2];
    const growth = growthRates[index] || 0;
    return growth > 0 ? "text-green-600" : growth < 0 ? "text-red-600" : "text-gray-600";
  };

  const getGrowthIcon = (index: number) => {
    const growthRates = [12, 8, -3, 5, 2];
    const growth = growthRates[index] || 0;
    return growth > 0 ? TrendingUp : growth < 0 ? TrendingDown : TrendingUp;
  };

  const getGrowthValue = (index: number) => {
    const growthRates = [12, 8, -3, 5, 2];
    const growth = growthRates[index] || 0;
    return `${growth > 0 ? '+' : ''}${growth}%`;
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Top Products</CardTitle>
          <Button 
            variant="ghost"
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            onClick={() => window.location.href = "/products"}
          >
            View all
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {products.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No products available
            </div>
          ) : (
            products.slice(0, 5).map((product, index) => {
              const GrowthIcon = getGrowthIcon(index);
              
              return (
                <div 
                  key={product.id}
                  className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                      <i className={`${product.iconClass || 'fas fa-box'} text-white`}></i>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{product.name}</p>
                      <p className="text-sm text-gray-500">{product.licenseCount} active licenses</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">${product.revenue.toLocaleString()}</p>
                    <p className={`text-sm flex items-center ${getGrowthColor(index)}`}>
                      <GrowthIcon size={12} className="mr-1" />
                      {getGrowthValue(index)}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
