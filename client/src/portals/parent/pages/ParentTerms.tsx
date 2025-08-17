import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  ArrowLeft,
  Calendar,
  Clock,
  BookOpen,
  LogOut,
  GraduationCap
} from "lucide-react";
import { useLocation } from "wouter";
import type { User, SchoolTerm } from "@shared/schema";

export default function ParentTerms() {
  const [, setLocation] = useLocation();
  const [selectedYear, setSelectedYear] = useState<string>("");

  const { data: currentUser } = useQuery<User>({
    queryKey: ["/api/auth/me"],
  });

  // Fetch academic years
  const { data: academicYears = [] } = useQuery<string[]>({
    queryKey: ["/api/school-terms/academic-years"],
    enabled: !!currentUser?.id,
  });

  // Fetch school terms for selected year or current year
  const { data: schoolTerms = [], isLoading } = useQuery<SchoolTerm[]>({
    queryKey: ["/api/school-terms", selectedYear],
    enabled: !!currentUser?.id,
  });

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
      window.location.href = "/parent-login";
    } catch (error) {
      console.error("Logout error:", error);
      window.location.href = "/parent-login";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getTermStatus = (startDate: string, endDate: string) => {
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (now < start) return { status: 'upcoming', color: 'bg-blue-100 text-blue-800' };
    if (now >= start && now <= end) return { status: 'current', color: 'bg-green-100 text-green-800' };
    return { status: 'completed', color: 'bg-gray-100 text-gray-800' };
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setLocation("/parent-dashboard")}
                className="text-gray-600 hover:text-gray-900"
                data-testid="button-back"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
              <h1 className="text-xl font-semibold text-gray-900">School Terms</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Avatar className="h-8 w-8">
                <AvatarFallback>
                  {currentUser.name.split(' ').map((n: string) => n[0]).join('').toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm text-gray-700">{currentUser.name}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-500 hover:text-gray-700"
                data-testid="button-logout"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center mb-4">
            <GraduationCap className="w-8 h-8 text-blue-600 mr-3" />
            <div>
              <h2 className="text-3xl font-bold text-gray-900">School Terms & Calendar</h2>
              <p className="text-gray-600 mt-1">
                View your school's academic calendar and term dates
              </p>
            </div>
          </div>

          {/* Academic Year Filter */}
          {academicYears.length > 0 && (
            <div className="flex items-center space-x-4">
              <label className="text-sm font-medium text-gray-700">Academic Year:</label>
              <select 
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                data-testid="select-academic-year"
              >
                <option value="">Current Year</option>
                {academicYears.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Terms Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-gray-300 rounded w-3/4 mb-4"></div>
                  <div className="h-3 bg-gray-300 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : schoolTerms.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {schoolTerms.map((term) => {
              const termStatus = getTermStatus(term.startDate, term.endDate);
              return (
                <Card key={term.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        {term.name}
                      </CardTitle>
                      <Badge className={termStatus.color}>
                        {termStatus.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{term.academicYear}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <Calendar className="w-4 h-4 mr-2" />
                        <div>
                          <p className="font-medium">Start Date</p>
                          <p>{formatDate(term.startDate)}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center text-sm text-gray-600">
                        <Clock className="w-4 h-4 mr-2" />
                        <div>
                          <p className="font-medium">End Date</p>
                          <p>{formatDate(term.endDate)}</p>
                        </div>
                      </div>

                      {term.description && (
                        <div className="pt-2 border-t">
                          <p className="text-sm text-gray-700">{term.description}</p>
                        </div>
                      )}

                      <div className="pt-2">
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Duration</span>
                          <span>
                            {Math.ceil((new Date(term.endDate).getTime() - new Date(term.startDate).getTime()) / (1000 * 60 * 60 * 24))} days
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">No Terms Available</h3>
            <p className="text-gray-500">
              {selectedYear 
                ? `No school terms found for ${selectedYear}` 
                : "No school terms have been set up yet"
              }
            </p>
          </div>
        )}

        {/* Information Box */}
        <div className="mt-8">
          <Card className="border-l-4 border-l-blue-500 bg-blue-50">
            <CardContent className="p-4">
              <div className="flex items-start">
                <BookOpen className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900 mb-1">About School Terms</h4>
                  <p className="text-sm text-blue-800">
                    This calendar shows your school's official term dates. Important events, 
                    holidays, and assessment periods are aligned with these terms. For specific 
                    events and activities, check your Activity Feed or contact the school directly.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}