import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Mail, 
  User as UserIcon, 
  Calendar, 
  BookOpen, 
  Bell, 
  Settings,
  LogOut,
  MessageSquare
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import type { Parent, Student, User, School } from "@shared/schema";

export default function ParentDashboard() {
  const [, setLocation] = useLocation();

  const { data: currentUser } = useQuery<User>({
    queryKey: ["/api/auth/me"],
  });

  // Use optimized single API call for all dashboard data
  const { data: dashboardData } = useQuery<{
    parent: Parent;
    child: Student;
    school: School;
    recentEmails: any[];
  }>({
    queryKey: ["/api/parent/dashboard-data"],
    enabled: !!currentUser?.id,
  });

  // Activity feed data for stats
  const { data: activityData = [] } = useQuery({
    queryKey: ["/api/activity-feed"],
    enabled: !!currentUser?.id,
  });

  const { data: welcomeData, isLoading: welcomeLoading } = useQuery<{ message: string }>({
    queryKey: ["/api/dashboard/welcome-message"],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Calculate activity stats
  const activityStats = {
    newMessages: activityData?.filter((item: any) => item.type === 'news' || item.type === 'reminder').length || 0,
    upcomingEvents: activityData?.filter((item: any) => item.type === 'event').length || 0,
    galleryItems: activityData?.filter((item: any) => item.type === 'gallery').length || 0,
    totalNotifications: activityData?.length || 0
  };

  const parentProfile = dashboardData?.parent;
  const childInfo = dashboardData?.child;
  const schoolInfo = dashboardData?.school;
  const recentEmails = dashboardData?.recentEmails || [];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include", // Important for session cookies
      });
      // Force a complete page reload to clear all state
      window.location.href = "/parent-login";
    } catch (error) {
      console.error("Logout error:", error);
      // Even if logout fails, redirect to login page
      window.location.href = "/parent-login";
    }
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
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-gray-900">ChildCloud Parent Portal</h1>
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
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Welcome back, {currentUser.name}!
          </h2>
          {childInfo && (
            <p className="text-gray-600">
              Parent of {childInfo.name} • Class {childInfo.className}
              {schoolInfo && ` • ${schoolInfo.name}`}
            </p>
          )}
        </div>

        {/* Personalized Welcome Message */}
        <div className="mb-6">
          <Card className="border-l-4 border-l-green-500 bg-gradient-to-r from-green-50 to-emerald-50">
            <CardContent className="p-4">
              {welcomeLoading ? (
                <div className="animate-pulse">
                  <div className="h-6 bg-gray-300 rounded w-3/4"></div>
                </div>
              ) : (
                <p className="text-lg text-gray-800 font-medium">
                  {welcomeData?.message || "Welcome back to your child's learning journey!"}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6 text-center">
              <Mail className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-gray-900">{recentEmails.length}</h3>
              <p className="text-gray-600">Recent Messages</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 text-center">
              <Calendar className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-gray-900">{activityStats.upcomingEvents}</h3>
              <p className="text-gray-600">Upcoming Events</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 text-center">
              <BookOpen className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-gray-900">{activityStats.galleryItems}</h3>
              <p className="text-gray-600">Gallery Items</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6 text-center">
              <Bell className="w-8 h-8 text-orange-600 mx-auto mb-2" />
              <h3 className="text-2xl font-bold text-gray-900">{activityStats.totalNotifications}</h3>
              <p className="text-gray-600">Notifications</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Child Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <UserIcon className="w-5 h-5 mr-2" />
                Child Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              {childInfo ? (
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={childInfo.photoUrl || ''} />
                      <AvatarFallback className="text-lg">
                        {childInfo.name.split(' ').map((n: string) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-lg font-semibold">{childInfo.name}</h3>
                      <p className="text-gray-600">Class {childInfo.className}</p>
                      <Badge variant="secondary">{childInfo.gender}</Badge>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Date of Birth:</span>
                      <p>{new Date(childInfo.dateOfBirth).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <span className="font-medium">Class:</span>
                      <p>{childInfo.className}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-500">Loading child information...</p>
              )}
            </CardContent>
          </Card>

          {/* Recent Messages */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MessageSquare className="w-5 h-5 mr-2" />
                Recent Messages
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentEmails.length > 0 ? (
                <div className="space-y-3">
                  {recentEmails.slice(0, 3).map((email: any) => (
                    <div key={email.id} className="border-l-4 border-blue-500 pl-4 py-2">
                      <h4 className="font-medium text-sm">{email.subject}</h4>
                      <p className="text-xs text-gray-600">
                        {new Date(email.createdAt).toLocaleDateString()}
                      </p>
                      <Badge variant="outline" className="mt-1">
                        {email.status}
                      </Badge>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full mt-4">
                    View All Messages
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Mail className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">No messages yet</h3>
                  <p className="text-gray-500">You'll see school communications here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mt-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Button variant="outline" className="h-20 flex-col">
              <Settings className="w-6 h-6 mb-2" />
              Profile Settings
            </Button>
            <Button variant="outline" className="h-20 flex-col">
              <Bell className="w-6 h-6 mb-2" />
              Notifications
            </Button>
            <Button 
              variant="outline" 
              className="h-20 flex-col"
              onClick={() => setLocation("/parent-terms")}
              data-testid="button-terms"
            >
              <Calendar className="w-6 h-6 mb-2" />
              School Terms
            </Button>
            <Button variant="outline" className="h-20 flex-col">
              <Calendar className="w-6 h-6 mb-2" />
              Calendar
            </Button>
            <Button variant="outline" className="h-20 flex-col">
              <MessageSquare className="w-6 h-6 mb-2" />
              Messages
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}