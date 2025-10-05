import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  School,
  Users,
  GraduationCap,
  UserCheck,
  TrendingUp,
  Building,
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OnlinePresenceCard } from "@/components/OnlinePresenceCard";
import { AttendanceSummaryCard } from "@/components/AttendanceSummaryCard";
import { ActiveStudentsChart } from "@/components/ActiveStudentsChart";
import { GenderRatioCard } from "@/components/GenderRatioCard";
import { useLocation } from "wouter";

interface DashboardStats {
  totalSchools: number;
  totalStaff: number;
  totalStudents: number;
  totalParents: number;
  totalClassrooms: number;
  totalTermDates: number;
  activeStaff: number;
  activeParents: number;
  userRole: string;
  schoolId?: string;
}

interface ActivityItem {
  id: string;
  type: string;
  message: string;
  timestamp: string;
  schoolName?: string;
}

export default function Dashboard() {
  const [, setLocation] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: activities = [], isLoading: activitiesLoading } = useQuery<
    ActivityItem[]
  >({
    queryKey: ["/api/dashboard/activity"],
  });

  const { data: welcomeData, isLoading: welcomeLoading } = useQuery<{
    message: string;
  }>({
    queryKey: ["/api/dashboard/welcome-message"],
    staleTime: 1000 * 60 * 5,
  });

  // Fetch school information for non-platform admin users
  const { data: userSchool } = useQuery<{
    id: string;
    name: string;
    address?: string;
    country?: string;
  }>({
    queryKey: ["/api/schools", stats?.schoolId],
    enabled: !!stats?.schoolId && stats?.userRole !== "platform_admin",
    retry: false,
  });

  // Onboarding steps logic (uses `stats`)
  const getOnboardingReminder = (): {
    message: string;
    actionText: string;
    link: string;
    icon: JSX.Element;
    isCompleted?: boolean;
  } | null => {
    if (!stats) return null;

    const steps = [
      {
        check: stats.totalStaff === 0,
        message: "Invite your staff members.",
        actionText: "Add Staff",
        link: "/staff",
        icon: <UserCheck className="w-5 h-5 text-orange-600" />,
      },
      {
        check: stats.totalClassrooms === 0,
        message: "Add your first classroom to get started.",
        actionText: "Add Classroom",
        link: "/classrooms",
        icon: <Building className="w-5 h-5 text-purple-600" />,
      },
      {
        check: stats.totalStudents === 0,
        message: "Add your first student.",
        actionText: "Add Student",
        link: "/students",
        icon: <GraduationCap className="w-5 h-5 text-yellow-600" />,
      },
      {
        check: stats.totalParents === 0,
        message: "Add parent profiles for your students.",
        actionText: "Add Parents",
        link: "/parents",
        icon: <Users className="w-5 h-5 text-blue-600" />,
      },
      {
        check: (stats.totalTermDates || 0) === 0,
        message: "Set your school's term dates.",
        actionText: "Set Term Dates",
        link: "/terms",
        icon: <Calendar className="w-5 h-5 text-green-600" />,
      },
    ];

    const incompleteStep = steps.find((step) => step.check);
    if (incompleteStep) {
      return {
        message: incompleteStep.message,
        actionText: incompleteStep.actionText,
        link: incompleteStep.link,
        icon: incompleteStep.icon,
      };
    }

    return {
      message: "Keep parent engagment up by sharing photos, news and events!",
      actionText: "Send Broadcast",
      link: "/content",
      icon: <CheckCircle className="w-5 h-5 text-green-600" />,
      isCompleted: true,
    };
  };

  // Loading skeleton while stats load
  if (statsLoading) {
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
            {stats?.userRole === "platform_admin"
              ? "Master Dashboard"
              : `${userSchool?.name || "School"} Dashboard`}
          </h2>
          <p className="text-gray-600 mt-2">
            {stats?.userRole === "platform_admin"
              ? "ChildCloud Platform Management - All Schools Overview"
              : "School Management Portal - Your School Data Only"}
          </p>
        </div>

        {/* Onboarding Reminder Banner */}
        <div className="mb-6">
          {(() => {
            const reminder = getOnboardingReminder();
            if (!reminder) return null;

            return (
              <Card
                className={`border-l-4 ${
                  reminder.isCompleted
                    ? "border-l-green-500 bg-gradient-to-r from-green-50 to-emerald-50"
                    : "border-l-orange-500 bg-gradient-to-r from-orange-50 to-amber-50"
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
                    <div className="flex items-center space-x-3">
                      {reminder.isCompleted ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-orange-600" />
                      )}
                      <p className="text-lg text-gray-800 font-medium">
                        {reminder.message}
                      </p>
                    </div>
                    <Button
                      onClick={() => setLocation(reminder.link)}
                      className={`w-full sm:w-auto flex-shrink-0 ${
                        reminder.isCompleted
                          ? "bg-green-600 hover:bg-green-700"
                          : "bg-orange-600 hover:bg-orange-700"
                      }`}
                    >
                      {reminder.actionText}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })()}
        </div>

        {/* Stats Cards */}
        <div
          className={`grid grid-cols-1 gap-6 mb-8 ${
            stats?.userRole === "platform_admin"
              ? "md:grid-cols-5"
              : "md:grid-cols-4"
          }`}
        >
          {/* Only show Global Schools card to platform admin */}
          {stats?.userRole === "platform_admin" && (
            <Card
              className="stats-card text-white cursor-pointer hover:scale-105 transition-transform duration-200"
              onClick={() => setLocation("/schools")}
            >
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-3xl font-bold">
                      {stats?.totalSchools || 0}
                    </h3>
                    <p className="opacity-75">Global Schools</p>
                  </div>
                  <School className="w-8 h-8 opacity-50" />
                </div>
              </CardContent>
            </Card>
          )}

          <Card
            className="hover-lift cursor-pointer hover:scale-105 transition-transform duration-200"
            onClick={() => setLocation("/staff")}
          >
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-green-600">
                    {stats?.totalStaff || 0}
                  </h3>
                  <p className="text-gray-600">Active Staff</p>
                </div>
                <UserCheck className="w-8 h-8 text-green-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card
            className="hover-lift cursor-pointer hover:scale-105 transition-transform duration-200"
            onClick={() => setLocation("/students")}
          >
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-yellow-600">
                    {stats?.totalStudents || 0}
                  </h3>
                  <p className="text-gray-600">Active Students</p>
                </div>
                <GraduationCap className="w-8 h-8 text-yellow-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card
            className="hover-lift cursor-pointer hover:scale-105 transition-transform duration-200"
            onClick={() => setLocation("/parents")}
          >
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-blue-600">
                    {stats?.totalParents || 0}
                  </h3>
                  <p className="text-gray-600">Active Parents</p>
                </div>
                <Users className="w-8 h-8 text-blue-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card
            className="hover-lift cursor-pointer hover:scale-105 transition-transform duration-200"
            onClick={() => setLocation("/classrooms")}
          >
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-purple-600">
                    {stats?.totalClassrooms || 0}
                  </h3>
                  <p className="text-gray-600">Classrooms</p>
                </div>
                <Building className="w-8 h-8 text-purple-600 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity and Current Online */}
        <div
          className={`grid grid-cols-1 gap-6 ${stats?.userRole === "platform_admin" ? "lg:grid-cols-8" : "lg:grid-cols-3"}`}
        >
          <div
            className={
              stats?.userRole === "platform_admin"
                ? "lg:col-span-4"
                : "lg:col-span-1"
            }
          >
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                {activitiesLoading ? (
                  <div className="space-y-4">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="flex items-start space-x-3">
                        <div className="w-8 h-8 bg-gray-300 rounded-full animate-pulse"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-gray-300 rounded animate-pulse"></div>
                          <div className="h-3 bg-gray-200 rounded animate-pulse w-24"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : activities.length > 0 ? (
                  <div className="space-y-4">
                    {activities.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start space-x-3"
                      >
                        <div
                          className={`rounded-full p-2 ${
                            activity.type === "student"
                              ? "bg-green-500"
                              : activity.type === "school"
                                ? "bg-blue-500"
                                : activity.type === "staff"
                                  ? "bg-yellow-500"
                                  : activity.type === "parent"
                                    ? "bg-purple-500"
                                    : "bg-gray-500"
                          }`}
                        >
                          {activity.type === "student" && (
                            <GraduationCap className="w-4 h-4 text-white" />
                          )}
                          {activity.type === "school" && (
                            <School className="w-4 h-4 text-white" />
                          )}
                          {activity.type === "staff" && (
                            <UserCheck className="w-4 h-4 text-white" />
                          )}
                          {activity.type === "parent" && (
                            <Users className="w-4 h-4 text-white" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {activity.message}
                            {stats?.userRole === "platform_admin" &&
                              activity.schoolName && (
                                <span className="text-gray-500">
                                  {" "}
                                  at {activity.schoolName}
                                </span>
                              )}
                          </p>
                          <p className="text-xs text-gray-500">
                            {activity.timestamp}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    <p>No recent activity</p>
                    <p className="text-xs">
                      {stats?.userRole === "platform_admin"
                        ? "Activity from all schools will appear here"
                        : "Activity from your school will appear here"}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Current Online Card */}
          <div
            className={
              stats?.userRole === "platform_admin"
                ? "lg:col-span-2"
                : "lg:col-span-1"
            }
          >
            <OnlinePresenceCard
              userRole={stats?.userRole || ""}
              schoolId={stats?.schoolId}
            />
          </div>

          {/* Today's Attendance Card: show when we have a schoolId (any role) */}
          {!statsLoading && !!stats?.schoolId && (
            <div className="lg:col-span-1">
              <AttendanceSummaryCard
                userRole={stats?.userRole || ""}
                schoolId={stats?.schoolId}
              />
            </div>
          )}

          {/* Only show Global Schools to platform admin */}
          {stats?.userRole === "platform_admin" && (
            <div className="lg:col-span-2">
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
                        <div
                          className="bg-blue-600 h-1 rounded-full"
                          style={{ width: "50%" }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm">Australia</span>
                        <Badge
                          variant="secondary"
                          className="bg-green-100 text-green-800"
                        >
                          8
                        </Badge>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1">
                        <div
                          className="bg-green-600 h-1 rounded-full"
                          style={{ width: "33%" }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm">Canada</span>
                        <Badge
                          variant="secondary"
                          className="bg-blue-100 text-blue-800"
                        >
                          4
                        </Badge>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1">
                        <div
                          className="bg-blue-400 h-1 rounded-full"
                          style={{ width: "17%" }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Charts Section */}
        <div className="mt-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ActiveStudentsChart
              userRole={stats?.userRole || ""}
              schoolId={stats?.schoolId}
            />
            <GenderRatioCard
              userRole={stats?.userRole || ""}
              schoolId={stats?.schoolId}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
