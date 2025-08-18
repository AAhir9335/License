import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Key, Shield, Users, BarChart3, Mail, Download, Settings, Ban } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur-md">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Key className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">License Manager</h1>
              <p className="text-sm text-gray-500">Professional License Management</p>
            </div>
          </div>
          <Button onClick={handleLogin} className="bg-blue-600 hover:bg-blue-700">
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto text-center max-w-4xl">
          <h2 className="text-5xl font-bold text-gray-900 mb-6">
            Powerful License Management
            <br />
            <span className="text-blue-600">Made Simple</span>
          </h2>
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            Create, track, and manage digital product licenses across multiple platforms. 
            Prevent unauthorized use, increase revenue, and provide exceptional customer experience.
          </p>
          <Button 
            onClick={handleLogin} 
            size="lg" 
            className="bg-blue-600 hover:bg-blue-700 text-lg px-8 py-3"
          >
            Get Started Now
          </Button>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 px-4 bg-white">
        <div className="container mx-auto max-w-6xl">
          <h3 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Everything You Need for License Management
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Key className="text-blue-600" size={24} />
                </div>
                <CardTitle className="text-lg">License Generation</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Automatically generate unique license codes with customizable types and restrictions.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="text-green-600" size={24} />
                </div>
                <CardTitle className="text-lg">Security Control</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Domain-based activation, host banning, and protection against unauthorized use.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Users className="text-purple-600" size={24} />
                </div>
                <CardTitle className="text-lg">Customer Management</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Track customer licenses, activations, and provide comprehensive support.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <BarChart3 className="text-orange-600" size={24} />
                </div>
                <CardTitle className="text-lg">Analytics & Reports</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Detailed reporting on license usage, revenue, and system performance.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Mail className="text-red-600" size={24} />
                </div>
                <CardTitle className="text-lg">Email Automation</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Customizable email templates for license notifications and renewals.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Download className="text-indigo-600" size={24} />
                </div>
                <CardTitle className="text-lg">Update Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Automatic product updates and version management for licensed customers.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Settings className="text-yellow-600" size={24} />
                </div>
                <CardTitle className="text-lg">Multi-Platform</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Support for WordPress, PHP, .NET, Android, and other platforms via API.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-gray-200 hover:shadow-lg transition-shadow">
              <CardHeader className="text-center pb-4">
                <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Ban className="text-gray-600" size={24} />
                </div>
                <CardTitle className="text-lg">Domain Protection</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center">
                  Automatic domain blocking and license revocation for suspicious activities.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-blue-600">
        <div className="container mx-auto text-center max-w-4xl">
          <h3 className="text-3xl font-bold text-white mb-6">
            Ready to Secure Your Digital Products?
          </h3>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of developers who trust License Manager to protect their intellectual property.
          </p>
          <Button 
            onClick={handleLogin} 
            size="lg" 
            variant="secondary"
            className="text-lg px-8 py-3"
          >
            Start Managing Licenses
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 bg-gray-900">
        <div className="container mx-auto text-center">
          <p className="text-gray-400">
            © 2025 License Manager. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
