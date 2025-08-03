import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { School, Users, GraduationCap, UserCheck, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface DashboardStats {
  totalSchools: number;
  totalStaff: number;
  totalStudents: number;
  totalParents: number;
  activeStaff: number;
  activeParents: number;
  userRole: string;
  schoolId?: string;
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-48 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-300 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="p-6">
      <div className="container-fluid">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900">
            {stats?.userRole === 'platform_admin' ? 'Master Dashboard' : 'School Dashboard'}
          </h2>
          <p className="text-gray-600 mt-2">
            {stats?.userRole === 'platform_admin' 
              ? 'ChildCloud Platform Management - All Schools Overview'
              : 'School Management Portal - Your School Data Only'
            }
          </p>
          {stats?.userRole !== 'platform_admin' && (
            <div className="mt-3 px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full inline-block">
              🔒 GDPR/POPIA Compliant - Data isolated to your school only
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="stats-card text-white">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold">{stats?.totalSchools || 0}</h3>
                  <p className="opacity-75">
                    {stats?.userRole === 'platform_admin' ? 'Total Schools' : 'Your School'}
                  </p>
                </div>
                <School className="w-8 h-8 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="hover-lift">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-green-600">{stats?.totalStaff || 0}</h3>
                  <p className="text-gray-600">Staff Members</p>
                </div>
                <UserCheck className="w-8 h-8 text-green-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="hover-lift">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-yellow-600">{stats?.totalStudents || 0}</h3>
                  <p className="text-gray-600">Students</p>
                </div>
                <GraduationCap className="w-8 h-8 text-yellow-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="hover-lift">
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-blue-600">{stats?.totalParents || 0}</h3>
                  <p className="text-gray-600">Parents</p>
                </div>
                <Users className="w-8 h-8 text-blue-600 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity and Global Schools */}
        <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
          <div className="lg:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="bg-green-500 rounded-full p-2">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">New student enrolled at Greenfield Primary</p>
                      <p className="text-xs text-gray-500">2 hours ago</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="bg-blue-500 rounded-full p-2">
                      <School className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Sunshine Academy updated their profile</p>
                      <p className="text-xs text-gray-500">5 hours ago</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <div className="bg-yellow-500 rounded-full p-2">
                      <UserCheck className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">3 new teachers joined River Valley School</p>
                      <p className="text-xs text-gray-500">1 day ago</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Global Schools</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">United Kingdom</span>
                      <Badge variant="secondary">12</Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1">
                      <div className="bg-blue-600 h-1 rounded-full" style={{ width: '50%' }}></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Australia</span>
                      <Badge variant="secondary" className="bg-green-100 text-green-800">8</Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1">
                      <div className="bg-green-600 h-1 rounded-full" style={{ width: '33%' }}></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm">Canada</span>
                      <Badge variant="secondary" className="bg-blue-100 text-blue-800">4</Badge>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-1">
                      <div className="bg-blue-400 h-1 rounded-full" style={{ width: '17%' }}></div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
