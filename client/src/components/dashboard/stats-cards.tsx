import { Card, CardContent } from "@/components/ui/card";
import { Tag, DollarSign, Ban, Clock, TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface StatsCardsProps {
  stats?: {
    activeLicenses: number;
    totalRevenue: number;
    blockedDomains: number;
    expiringSoon: number;
  };
  isLoading: boolean;
}

export default function StatsCards({ stats, isLoading }: StatsCardsProps) {
  const cards = [
    {
      title: "Active Licenses",
      value: stats?.activeLicenses || 0,
      icon: Tag,
      color: "bg-green-500",
      growth: "+12%",
      growthType: "up" as const,
      subtitle: "from last month",
    },
    {
      title: "Total Revenue",
      value: `$${stats?.totalRevenue?.toLocaleString() || "0"}`,
      icon: DollarSign,
      color: "bg-blue-600",
      growth: "+8%",
      growthType: "up" as const,
      subtitle: "from last month",
    },
    {
      title: "Blocked Domains",
      value: stats?.blockedDomains || 0,
      icon: Ban,
      color: "bg-red-500",
      growth: "3",
      growthType: "up" as const,
      subtitle: "new this week",
    },
    {
      title: "Expiring Soon",
      value: stats?.expiringSoon || 0,
      icon: Clock,
      color: "bg-orange-500",
      growth: "Within 30 days",
      growthType: "neutral" as const,
      subtitle: "",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card, index) => {
        const Icon = card.icon;
        const GrowthIcon = card.growthType === "up" ? TrendingUp : 
                          card.growthType === "down" ? TrendingDown : Clock;
        
        return (
          <Card key={index} className="bg-white rounded-xl shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{card.title}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{card.value}</p>
                  <p className={`text-sm mt-1 flex items-center ${
                    card.growthType === "up" ? "text-green-600" : 
                    card.growthType === "down" ? "text-red-600" : 
                    "text-orange-600"
                  }`}>
                    <GrowthIcon className="mr-1" size={12} />
                    <span>{card.growth}</span>
                    {card.subtitle && <span className="ml-1">{card.subtitle}</span>}
                  </p>
                </div>
                <div className={`w-12 h-12 ${card.color} rounded-lg flex items-center justify-center`}>
                  <Icon className="text-white" size={24} />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
