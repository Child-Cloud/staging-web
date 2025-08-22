import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { School, Users, GraduationCap, UserCheck, TrendingUp, Building, AlertCircle, ArrowRight, Calendar, CheckCircle, Settings2, Save, X, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OnlinePresenceCard } from "@/components/OnlinePresenceCard";
import { SortableCard, DashboardCard } from "@/components/SortableCard";
import { ActiveStudentsChart } from "@/components/ActiveStudentsChart";
import { GenderRatioCard } from "@/components/GenderRatioCard";
import { useLocation } from "wouter";
import { useState } from "react";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragOverlay } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, rectSortingStrategy } from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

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

interface DashboardCustomization {
  id: string;
  userId: string;
  cardOrder: string[];
  hiddenCards: string[];
  createdAt: string;
  updatedAt: string;
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const [isEditMode, setIsEditMode] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Onboarding steps logic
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
        icon: <UserCheck className="w-5 h-5 text-orange-600" />
      },
      {
        check: stats.totalClassrooms === 0,
        message: "Add your first classroom to get started.",
        actionText: "Add Classroom",
        link: "/classrooms", 
        icon: <Building className="w-5 h-5 text-purple-600" />
      },
      {
        check: stats.totalStudents === 0,
        message: "Add your first student.",
        actionText: "Add Student",
        link: "/students",
        icon: <GraduationCap className="w-5 h-5 text-yellow-600" />
      },
      {
        check: stats.totalParents === 0,
        message: "Add parent profiles for your students.",
        actionText: "Add Parents",
        link: "/parents",
        icon: <Users className="w-5 h-5 text-blue-600" />
      },
      {
        check: (stats.totalTermDates || 0) === 0,
        message: "Set your school's term dates.",
        actionText: "Set Term Dates",
        link: "/terms",
        icon: <Calendar className="w-5 h-5 text-green-600" />
      }
    ];

    // Find first incomplete step
    const incompleteStep = steps.find(step => step.check);
    
    if (incompleteStep) {
      return {
        message: incompleteStep.message,
        actionText: incompleteStep.actionText,
        link: incompleteStep.link,
        icon: incompleteStep.icon
      };
    }

    // All steps complete - show engagement prompt
    return {
      message: "Keep parent engagment up by sharing photos, news and events!",
      actionText: "Send Broadcast",
      link: "/content",
      icon: <CheckCircle className="w-5 h-5 text-green-600" />,
      isCompleted: true
    };
  };
  
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: activities = [], isLoading: activitiesLoading } = useQuery<ActivityItem[]>({
    queryKey: ["/api/dashboard/activity"],
  });

  const { data: welcomeData, isLoading: welcomeLoading } = useQuery<{ message: string }>({
    queryKey: ["/api/dashboard/welcome-message"],
    staleTime: 1000 * 60 * 5, // 5 minutes - cache for reasonable time but still refresh periodically
  });

  // Fetch school information for non-platform admin users
  const { data: userSchool } = useQuery<{ id: string; name: string; address?: string; country?: string }>({
    queryKey: ['/api/schools', stats?.schoolId],
    enabled: !!stats?.schoolId && stats?.userRole !== 'platform_admin',
    retry: false,
  });

  // Dashboard customization queries
  const { data: customization } = useQuery<DashboardCustomization | null>({
    queryKey: ['/api/dashboard/customization'],
    staleTime: 1000 * 60 * 5, // Cache for 5 minutes
  });

  const saveCustomizationMutation = useMutation({
    mutationFn: async (data: { cardOrder: string[]; hiddenCards: string[] }) => {
      return apiRequest('/api/dashboard/customization', {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/customization'] });
      toast({
        title: "Dashboard Updated",
        description: "Your dashboard layout has been saved.",
      });
      setIsEditMode(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save dashboard layout.",
        variant: "destructive",
      });
    },
  });

  const resetCustomizationMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/dashboard/customization', {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/customization'] });
      toast({
        title: "Dashboard Reset",
        description: "Your dashboard has been reset to default layout.",
      });
      setIsEditMode(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to reset dashboard layout.",
        variant: "destructive",
      });
    },
  });

  // Create dashboard cards with default order
  const createDashboardCards = (): DashboardCard[] => {
    const cards: DashboardCard[] = [];

    if (stats) {
      if (stats.userRole === 'platform_admin') {
        cards.push(
          {
            id: 'schools',
            title: 'Schools',
            component: (
              <Card className="h-full bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200" data-testid="card-schools">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-indigo-800">Schools</CardTitle>
                  <School className="h-4 w-4 text-indigo-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-indigo-900">{stats.totalSchools}</div>
                  <p className="text-xs text-indigo-600">Active schools</p>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'staff',
            title: 'Staff',
            component: (
              <Card className="h-full bg-gradient-to-br from-green-50 to-green-100 border-green-200" data-testid="card-staff">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-green-800">Staff Members</CardTitle>
                  <Users className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-900">{stats.totalStaff}</div>
                  <p className="text-xs text-green-600">Total staff members</p>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'students',
            title: 'Students',
            component: (
              <Card className="h-full bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200" data-testid="card-students">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-orange-800">Students</CardTitle>
                  <GraduationCap className="h-4 w-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-900">{stats.totalStudents}</div>
                  <p className="text-xs text-orange-600">Total students</p>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'parents',
            title: 'Parents',
            component: (
              <Card className="h-full bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200" data-testid="card-parents">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-blue-800">Parents</CardTitle>
                  <UserCheck className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-900">{stats.totalParents}</div>
                  <p className="text-xs text-blue-600">Registered parents</p>
                </CardContent>
              </Card>
            ),
          }
        );
      } else {
        // School admin view
        cards.push(
          {
            id: 'staff',
            title: 'Staff',
            component: (
              <Card className="h-full bg-gradient-to-br from-green-50 to-green-100 border-green-200" data-testid="card-staff">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-green-800">Staff Members</CardTitle>
                  <Users className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-900">{stats.totalStaff}</div>
                  <p className="text-xs text-green-600">Total staff members</p>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'students',
            title: 'Students',
            component: (
              <Card className="h-full bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200" data-testid="card-students">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-orange-800">Students</CardTitle>
                  <GraduationCap className="h-4 w-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-900">{stats.totalStudents}</div>
                  <p className="text-xs text-orange-600">Total students</p>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'parents',
            title: 'Parents',
            component: (
              <Card className="h-full bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200" data-testid="card-parents">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-blue-800">Parents</CardTitle>
                  <UserCheck className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-900">{stats.totalParents}</div>
                  <p className="text-xs text-blue-600">Registered parents</p>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'classrooms',
            title: 'Classrooms',
            component: (
              <Card className="h-full bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200" data-testid="card-classrooms">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-purple-800">Classrooms</CardTitle>
                  <Building className="h-4 w-4 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-900">{stats.totalClassrooms}</div>
                  <p className="text-xs text-purple-600">Active classrooms</p>
                </CardContent>
              </Card>
            ),
          }
        );
      }

      // Add common cards for both roles
      cards.push(
        {
          id: 'online-presence',
          title: 'Online Presence',
          component: <OnlinePresenceCard userRole={stats.userRole} schoolId={stats.schoolId} />,
          gridClass: 'md:col-span-2 lg:col-span-2',
        },
        {
          id: 'active-students',
          title: 'Active Students',
          component: <ActiveStudentsChart />,
          gridClass: 'md:col-span-2 lg:col-span-2',
        },
        {
          id: 'gender-ratio',
          title: 'Gender Ratio',
          component: <GenderRatioCard />,
          gridClass: 'md:col-span-2 lg:col-span-2',
        }
      );

      if (activities && activities.length > 0) {
        cards.push({
          id: 'recent-activity',
          title: 'Recent Activity',
          component: (
            <Card className="h-full" data-testid="card-recent-activity">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="space-y-2">
                {activities.slice(0, 3).map((activity) => (
                  <div key={activity.id} className="flex items-center space-x-2 text-sm">
                    <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                    <div className="flex-1 truncate">
                      <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                        {activity.message}
                      </p>
                      <p className="text-xs text-gray-400">{activity.timestamp}</p>
                    </div>
                  </div>
                ))}
                {activities.length > 3 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => setLocation('/activity')}
                    data-testid="button-view-all-activity"
                  >
                    View All Activity
                    <ArrowRight className="ml-2 h-3 w-3" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ),
          gridClass: 'md:col-span-2 lg:col-span-2',
        });
      }
    }

    return cards;
  };

  const defaultCards = createDashboardCards();
  const [cardOrder, setCardOrder] = useState<string[]>(
    customization?.cardOrder || defaultCards.map(card => card.id)
  );

  // Update card order when customization loads
  if (customization && cardOrder.length !== customization.cardOrder.length) {
    setCardOrder(customization.cardOrder);
  }

  const sortedCards = cardOrder
    .map(id => defaultCards.find(card => card.id === id))
    .filter((card): card is DashboardCard => card !== undefined)
    .filter(card => !customization?.hiddenCards.includes(card.id));

  // Drag and drop handlers
  const handleDragStart = (event: any) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    setActiveId(null);

    if (active.id !== over?.id) {
      setCardOrder((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSave = () => {
    saveCustomizationMutation.mutate({
      cardOrder,
      hiddenCards: customization?.hiddenCards || [],
    });
  };

  const handleCancel = () => {
    if (customization) {
      setCardOrder(customization.cardOrder);
    } else {
      setCardOrder(defaultCards.map(card => card.id));
    }
    setIsEditMode(false);
  };

  const handleReset = () => {
    resetCustomizationMutation.mutate();
  };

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
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">
                {stats?.userRole === 'platform_admin' 
                  ? 'Master Dashboard' 
                  : `${userSchool?.name || 'School'} Dashboard`}
              </h2>
              <p className="text-gray-600 mt-2">
                {stats?.userRole === 'platform_admin' 
                  ? 'ChildCloud Platform Management - All Schools Overview'
                  : 'School Management Portal - Your School Data Only'
                }
              </p>
            </div>
            
            {/* Dashboard Customization Controls */}
            <div className="flex items-center space-x-2">
              {isEditMode ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancel}
                    disabled={saveCustomizationMutation.isPending}
                    data-testid="button-cancel-customization"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Cancel
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleReset}
                    disabled={resetCustomizationMutation.isPending}
                    data-testid="button-reset-customization"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={saveCustomizationMutation.isPending}
                    data-testid="button-save-customization"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {saveCustomizationMutation.isPending ? "Saving..." : "Save"}
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditMode(true)}
                  data-testid="button-customize-dashboard"
                >
                  <Settings2 className="w-4 h-4 mr-2" />
                  Customize
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Onboarding Reminder Banner */}
        <div className="mb-6">
          {(() => {
            const reminder = getOnboardingReminder();
            if (!reminder) return null;

            return (
              <Card className={`border-l-4 ${
                reminder.isCompleted 
                  ? 'border-l-green-500 bg-gradient-to-r from-green-50 to-emerald-50' 
                  : 'border-l-orange-500 bg-gradient-to-r from-orange-50 to-amber-50'
              }`}>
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
                      className={`w-full sm:w-auto flex-shrink-0 ${reminder.isCompleted ? 'bg-green-600 hover:bg-green-700' : 'bg-orange-600 hover:bg-orange-700'}`}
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

        {/* Customizable Dashboard Cards */}
        {isEditMode && (
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <Settings2 className="w-4 h-4 inline mr-2" />
              You're in edit mode. Drag and drop the cards below to rearrange them. Click "Save" to keep your changes.
            </p>
          </div>
        )}
        
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={sortedCards.map(card => card.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {sortedCards.map((card) => (
                <SortableCard key={card.id} card={card} />
              ))}
            </div>
          </SortableContext>
          
          <DragOverlay>
            {activeId ? (
              <div className="opacity-50">
                {sortedCards.find(card => card.id === activeId)?.component}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>

        {/* Recent Activity and Current Online */}
        <div className={`grid grid-cols-1 gap-6 ${stats?.userRole === 'platform_admin' ? 'lg:grid-cols-8' : 'lg:grid-cols-2'}`}>
          <div className={stats?.userRole === 'platform_admin' ? 'lg:col-span-4' : 'lg:col-span-1'}>
            <Card>
              <CardHeader>
                <CardTitle>
                  Recent Activity
                </CardTitle>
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
                      <div key={activity.id} className="flex items-start space-x-3">
                        <div className={`rounded-full p-2 ${
                          activity.type === 'student' ? 'bg-green-500' :
                          activity.type === 'school' ? 'bg-blue-500' :
                          activity.type === 'staff' ? 'bg-yellow-500' :
                          activity.type === 'parent' ? 'bg-purple-500' :
                          'bg-gray-500'
                        }`}>
                          {activity.type === 'student' && <GraduationCap className="w-4 h-4 text-white" />}
                          {activity.type === 'school' && <School className="w-4 h-4 text-white" />}
                          {activity.type === 'staff' && <UserCheck className="w-4 h-4 text-white" />}
                          {activity.type === 'parent' && <Users className="w-4 h-4 text-white" />}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {activity.message}
                            {stats?.userRole === 'platform_admin' && activity.schoolName && (
                              <span className="text-gray-500"> at {activity.schoolName}</span>
                            )}
                          </p>
                          <p className="text-xs text-gray-500">{activity.timestamp}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    <p>No recent activity</p>
                    <p className="text-xs">
                      {stats?.userRole === 'platform_admin' 
                        ? 'Activity from all schools will appear here'
                        : 'Activity from your school will appear here'
                      }
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Current Online Card */}
          <div className={stats?.userRole === 'platform_admin' ? 'lg:col-span-2' : 'lg:col-span-1'}>
            <OnlinePresenceCard 
              userRole={stats?.userRole || ''} 
              schoolId={stats?.schoolId} 
            />
          </div>
          
          {/* Only show Global Schools to platform admin */}
          {stats?.userRole === 'platform_admin' && (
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
          )}
        </div>

        {/* Charts Section */}
        <div className="mt-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ActiveStudentsChart 
              userRole={stats?.userRole || ''} 
              schoolId={stats?.schoolId} 
            />
            <GenderRatioCard 
              userRole={stats?.userRole || ''} 
              schoolId={stats?.schoolId} 
            />
          </div>
        </div>
      </div>
    </section>
  );
}
