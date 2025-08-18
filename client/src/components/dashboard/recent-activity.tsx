import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ActivityLog } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";

interface RecentActivityProps {
  activity: ActivityLog[];
}

export default function RecentActivity({ activity }: RecentActivityProps) {
  const getActivityIcon = (action: string) => {
    switch (action) {
      case "license_activated":
      case "license_created":
        return "bg-green-500";
      case "license_updated":
        return "bg-blue-500";
      case "domain_blocked":
      case "license_revoked":
        return "bg-red-500";
      case "license_expired":
        return "bg-orange-500";
      default:
        return "bg-gray-500";
    }
  };

  const getActivityBadge = (action: string) => {
    switch (action) {
      case "license_activated":
        return <Badge className="bg-green-500">Success</Badge>;
      case "license_created":
        return <Badge className="bg-blue-600">Created</Badge>;
      case "domain_blocked":
        return <Badge className="bg-red-500">Blocked</Badge>;
      case "license_expired":
        return <Badge className="bg-orange-500">Expired</Badge>;
      case "license_updated":
        return <Badge className="bg-blue-500">Updated</Badge>;
      default:
        return <Badge variant="secondary">Activity</Badge>;
    }
  };

  return (
    <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Recent Activity</CardTitle>
          <Button 
            variant="ghost" 
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            onClick={() => window.location.href = "/reports"}
          >
            View all
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activity.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No recent activity
            </div>
          ) : (
            activity.slice(0, 5).map((log) => (
              <div 
                key={log.id} 
                className="flex items-center space-x-4 p-3 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <div className={`w-2 h-2 ${getActivityIcon(log.action)} rounded-full`}></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{log.description}</p>
                  <p className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(log.createdAt))} ago
                  </p>
                </div>
                {getActivityBadge(log.action)}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
