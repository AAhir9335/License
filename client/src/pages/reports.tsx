import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from "recharts";
import { 
  TrendingUp, 
  Users, 
  Package, 
  Activity, 
  Shield, 
  Download,
  AlertCircle,
  CheckCircle,
  XCircle,
  FileText,
  Calendar,
  Download as Export
} from "lucide-react";
import { DateRange } from "react-day-picker";
import { addDays, format, subDays } from "date-fns";

interface StatsOverview {
  totalLicenses: number;
  activeLicenses: number;
  totalRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  bannedDomains: number;
  failedVerifications: number;
  successfulVerifications: number;
}

interface ChartData {
  name: string;
  value: number;
  color?: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export default function Reports() {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });
  const [selectedProduct, setSelectedProduct] = useState("all");
  const [exportFormat, setExportFormat] = useState("csv");

  // Fetch overview stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/reports/overview"],
  });

  // Fetch products for filtering
  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
  });

  // Fetch license analytics
  const { data: licenseData = [] } = useQuery({
    queryKey: ["/api/reports/licenses", dateRange, selectedProduct],
  });

  // Fetch auto-ban stats
  const { data: autoBanStats } = useQuery({
    queryKey: ["/api/autoban/stats", 30],
  });

  // Mock data for demonstration - in real app this would come from API
  const mockLicenseStatusData = [
    { name: 'Active', value: stats?.activeLicenses || 0, color: '#22C55E' },
    { name: 'Expired', value: (stats?.totalLicenses || 0) - (stats?.activeLicenses || 0), color: '#EF4444' },
    { name: 'Revoked', value: 5, color: '#F97316' },
  ];

  const mockRevenueData = [
    { month: 'Jan', revenue: 4500, licenses: 45 },
    { month: 'Feb', revenue: 5200, licenses: 52 },
    { month: 'Mar', revenue: 6800, licenses: 68 },
    { month: 'Apr', revenue: 7200, licenses: 72 },
    { month: 'May', revenue: 8900, licenses: 89 },
    { month: 'Jun', revenue: 9600, licenses: 96 },
  ];

  const mockTopProducts = [
    { name: 'WordPress Plugin Pro', licenses: 125, revenue: 12500 },
    { name: 'React Components Library', licenses: 89, revenue: 8900 },
    { name: 'PHP Framework', licenses: 67, revenue: 6700 },
    { name: 'Mobile App Template', licenses: 45, revenue: 4500 },
  ];

  const mockVerificationData = [
    { date: '2024-01-01', successful: 150, failed: 12 },
    { date: '2024-01-02', successful: 180, failed: 8 },
    { date: '2024-01-03', successful: 165, failed: 15 },
    { date: '2024-01-04', successful: 200, failed: 5 },
    { date: '2024-01-05', successful: 175, failed: 10 },
    { date: '2024-01-06', successful: 190, failed: 7 },
    { date: '2024-01-07', successful: 210, failed: 3 },
  ];

  const handleExport = (type: string) => {
    // This would trigger an actual export API call
    console.log(`Exporting ${type} data as ${exportFormat}`);
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">Reports & Analytics</h1>
          <p className="text-muted-foreground">
            Comprehensive insights into your license management system
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <Select value={exportFormat} onValueChange={setExportFormat}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="csv">CSV</SelectItem>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="xlsx">Excel</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" className="flex items-center gap-2">
            <Export className="h-4 w-4" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
          <div>
            <DatePickerWithRange
              date={dateRange}
              onDateChange={setDateRange}
            />
          </div>
          
          <Select value={selectedProduct} onValueChange={setSelectedProduct}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="All Products" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Products</SelectItem>
              {products.map((product: any) => (
                <SelectItem key={product.id} value={product.id}>
                  {product.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Licenses</p>
                <p className="text-2xl font-bold">{stats?.totalLicenses || 0}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Licenses</p>
                <p className="text-2xl font-bold text-green-600">{stats?.activeLicenses || 0}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">${stats?.totalRevenue || 0}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Customers</p>
                <p className="text-2xl font-bold">{stats?.totalCustomers || 0}</p>
              </div>
              <Users className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="licenses">Licenses</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* License Status Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>License Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={mockLicenseStatusData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {mockLicenseStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Top Products */}
            <Card>
              <CardHeader>
                <CardTitle>Top Products</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockTopProducts.map((product, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {product.licenses} licenses
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${product.revenue}</p>
                        <Badge variant="outline">{index + 1}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="licenses">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* License Verification Trends */}
            <Card>
              <CardHeader>
                <CardTitle>License Verification Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={mockVerificationData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(date) => format(new Date(date), "MMM d")}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(date) => format(new Date(date), "MMM d, yyyy")}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="successful" 
                      stackId="1"
                      stroke="#22C55E" 
                      fill="#22C55E" 
                      fillOpacity={0.6}
                      name="Successful"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="failed" 
                      stackId="1"
                      stroke="#EF4444" 
                      fill="#EF4444" 
                      fillOpacity={0.6}
                      name="Failed"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* License Activity Stats */}
            <Card>
              <CardHeader>
                <CardTitle>License Activity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="font-medium">Successful Verifications</p>
                      <p className="text-sm text-muted-foreground">Last 7 days</p>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-green-600">
                    {stats?.successfulVerifications || 0}
                  </p>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <XCircle className="h-8 w-8 text-red-600" />
                    <div>
                      <p className="font-medium">Failed Verifications</p>
                      <p className="text-sm text-muted-foreground">Last 7 days</p>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-red-600">
                    {stats?.failedVerifications || 0}
                  </p>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Download className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="font-medium">Update Downloads</p>
                      <p className="text-sm text-muted-foreground">Last 30 days</p>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-blue-600">1,234</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="revenue">
          <Card>
            <CardHeader>
              <CardTitle>Revenue & License Growth</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={mockRevenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Bar yAxisId="left" dataKey="revenue" fill="#3B82F6" name="Revenue ($)" />
                  <Line 
                    yAxisId="right" 
                    type="monotone" 
                    dataKey="licenses" 
                    stroke="#10B981" 
                    strokeWidth={3}
                    name="Licenses Sold"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Auto-ban Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Auto-ban System
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <p className="text-3xl font-bold text-red-600">
                    {autoBanStats?.totalBannedDomains || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Banned Domains</p>
                </div>
                
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-600">
                    {autoBanStats?.recentlyBannedDomains || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Recent Bans</p>
                </div>
                
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {autoBanStats?.activeRules || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Active Rules</p>
                </div>
              </CardContent>
            </Card>

            {/* Failed Attempts */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Security Threats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-950/20 rounded-lg">
                  <div>
                    <p className="font-medium text-red-900 dark:text-red-100">
                      Suspicious Activity
                    </p>
                    <p className="text-sm text-red-600 dark:text-red-300">
                      Multiple failed attempts
                    </p>
                  </div>
                  <Badge variant="destructive">High</Badge>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
                  <div>
                    <p className="font-medium text-orange-900 dark:text-orange-100">
                      Invalid Keys
                    </p>
                    <p className="text-sm text-orange-600 dark:text-orange-300">
                      Repeated invalid usage
                    </p>
                  </div>
                  <Badge variant="secondary">Medium</Badge>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg">
                  <div>
                    <p className="font-medium text-yellow-900 dark:text-yellow-100">
                      Rate Limiting
                    </p>
                    <p className="text-sm text-yellow-600 dark:text-yellow-300">
                      Too many requests
                    </p>
                  </div>
                  <Badge variant="outline">Low</Badge>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => handleExport('licenses')}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Export License Data
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => handleExport('security')}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  Export Security Logs
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => handleExport('revenue')}
                >
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Export Revenue Report
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => handleExport('customers')}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Export Customer Data
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}