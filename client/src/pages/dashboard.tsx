import React, { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  School, 
  GraduationCap, 
  UserCheck, 
  TrendingUp, 
  ArrowRight, 
  Building, 
  AlertCircle, 
  CheckCircle,
  Settings2,
  Save,
  RotateCcw,
  X,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { DndContext, closestCenter, DragOverlay, DragStartEvent, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { useSensors, useSensor, PointerSensor } from '@dnd-kit/core';
import { SortableCard, type DashboardCard } from '@/components/SortableCard';
import { OnlinePresenceCard } from "@/components/OnlinePresenceCard";
import { ActiveStudentsChart } from "@/components/ActiveStudentsChart";
import { GenderRatioCard } from "@/components/GenderRatioCard";

interface DashboardStats {
  totalSchools: number;
  totalStaff: number;
  totalStudents: number;
  totalParents: number;
  totalClassrooms: number;
  userRole: string;
  schoolId?: string;
}

interface Activity {
  id: string;
  type: 'student' | 'school' | 'staff' | 'parent';
  message: string;
  timestamp: string;
  schoolName?: string;
}

interface OnboardingReminder {
  message: string;
  link: string;
  actionText: string;
  isCompleted: boolean;
}

interface DashboardCustomization {
  cardOrder: string[];
  hiddenCards: string[];
}

export default function Dashboard() {
  const { toast } = useToast();
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  // Dashboard customization state
  const [isEditMode, setIsEditMode] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch recent activities
  const { data: activities = [], isLoading: activitiesLoading } = useQuery<Activity[]>({
    queryKey: ["/api/dashboard/recent-activity"],
    refetchInterval: 60000, // Refresh every minute
  });

  // Fetch dashboard customization
  const { data: customization } = useQuery<DashboardCustomization>({
    queryKey: ["/api/dashboard/customization"],
  });

  // Save customization mutation
  const saveCustomizationMutation = useMutation({
    mutationFn: async (data: DashboardCustomization) => {
      const response = await fetch("/api/dashboard/customization", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to save customization");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Dashboard Customized",
        description: "Your dashboard layout has been saved.",
      });
      setIsEditMode(false);
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/customization"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save dashboard customization.",
        variant: "destructive",
      });
    },
  });

  // Reset customization mutation
  const resetCustomizationMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/dashboard/customization", {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to reset customization");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Dashboard Reset",
        description: "Your dashboard has been reset to default layout.",
      });
      setIsEditMode(false);
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/customization"] });
      // Reset local state
      setCardOrder(defaultCards.map(card => card.id));
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to reset dashboard customization.",
        variant: "destructive",
      });
    },
  });

  // Get welcome message based on user role and time
  const getWelcomeMessage = () => {
    const hour = new Date().getHours();
    let timeGreeting = '';
    
    if (hour < 12) {
      timeGreeting = 'Good morning';
    } else if (hour < 17) {
      timeGreeting = 'Good afternoon';
    } else {
      timeGreeting = 'Good evening';
    }

    const motivationalPhrases = [
      "Let's make today amazing! 🌟",
      "Ready to inspire young minds? 📚",
      "Time to shape the future! 🚀",
      "Education is the key to everything! 🔑",
      "Every child matters! 💙"
    ];
    
    const randomPhrase = motivationalPhrases[Math.floor(Math.random() * motivationalPhrases.length)];

    switch (stats?.userRole) {
      case 'platform_admin':
        return `${timeGreeting}! Welcome to the platform overview. ${randomPhrase}`;
      case 'school_admin':
        return `${timeGreeting}! Welcome back to your school dashboard. ${randomPhrase}`;
      case 'teacher':
        return `${timeGreeting}! Ready to make a difference in your students' lives? ${randomPhrase}`;
      default:
        return `${timeGreeting}! Welcome to your dashboard. ${randomPhrase}`;
    }
  };

  // Get onboarding reminder based on current state
  const getOnboardingReminder = (): OnboardingReminder | null => {
    if (!stats) return null;

    if (stats.userRole === 'platform_admin') {
      if (stats.totalSchools === 0) {
        return {
          message: "🎉 Welcome to ChildCloud! Start by adding your first school to get the platform rolling.",
          link: "/schools",
          actionText: "Add First School",
          isCompleted: false
        };
      }
      if (stats.totalStaff === 0) {
        return {
          message: "👨‍🏫 Great! Now let's add some staff members to help manage your schools.",
          link: "/staff",
          actionText: "Add Staff",
          isCompleted: false
        };
      }
      if (stats.totalStudents === 0) {
        return {
          message: "👦👧 Perfect! Time to enroll some students and bring life to your schools.",
          link: "/students",
          actionText: "Add Students",
          isCompleted: false
        };
      }
      if (stats.totalParents === 0) {
        return {
          message: "👨‍👩‍👧‍👦 Almost there! Connect parents to complete your school community.",
          link: "/parents",
          actionText: "Add Parents",
          isCompleted: false
        };
      }
      return {
        message: "🌟 Fantastic! Your platform is fully set up and ready to serve the education community.",
        link: "/schools",
        actionText: "View Schools",
        isCompleted: true
      };
    }

    if (stats.userRole === 'school_admin' || stats.userRole === 'teacher') {
      if (stats.totalStudents === 0) {
        return {
          message: "👦👧 Welcome! Let's start by enrolling some students in your school.",
          link: "/students",
          actionText: "Add Students",
          isCompleted: false
        };
      }
      if (stats.totalParents === 0) {
        return {
          message: "👨‍👩‍👧‍👦 Great progress! Now let's connect parents to build your school community.",
          link: "/parents",
          actionText: "Add Parents",
          isCompleted: false
        };
      }
      if (stats.totalClassrooms === 0) {
        return {
          message: "🏫 Excellent! Time to create classrooms to organize your students effectively.",
          link: "/classrooms",
          actionText: "Create Classrooms",
          isCompleted: false
        };
      }
      return {
        message: "🎓 Outstanding! Your school setup is complete and ready to provide excellent education.",
        link: "/students",
        actionText: "View Students",
        isCompleted: true
      };
    }

    return null;
  };

  // Create dashboard cards
  const createDashboardCards = (): DashboardCard[] => {
    const cards: DashboardCard[] = [];

    if (stats) {
      // Add role-specific cards
      if (stats.userRole === 'platform_admin') {
        cards.push(
          {
            id: 'schools',
            title: 'Schools',
            component: (
              <Card className="h-full bg-gradient-to-br from-indigo-50 to-blue-100 border-indigo-200" data-testid="card-schools">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-indigo-800">Schools</CardTitle>
                  <School className="h-4 w-4 text-indigo-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-indigo-900">{stats.totalSchools}</div>
                  <p className="text-xs text-indigo-600">Registered schools</p>
                </CardContent>
              </Card>
            ),
          },
          {
            id: 'staff',
            title: 'Staff',
            component: (
              <Card className="h-full bg-gradient-to-br from-green-50 to-emerald-100 border-green-200" data-testid="card-staff">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-green-800">Staff</CardTitle>
                  <UserCheck className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-900">{stats.totalStaff}</div>
                  <p className="text-xs text-green-600">Active staff members</p>
                </CardContent>
              </Card>
            ),
          }
        );
      }

      // Add common cards
      cards.push(
        {
          id: 'students',
          title: 'Students',
          component: (
            <Card className="h-full bg-gradient-to-br from-orange-50 to-amber-100 border-orange-200" data-testid="card-students">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-orange-800">Students</CardTitle>
                <GraduationCap className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-900">{stats.totalStudents}</div>
                <p className="text-xs text-orange-600">Enrolled students</p>
              </CardContent>
            </Card>
          ),
        },
        {
          id: 'parents',
          title: 'Parents',
          component: (
            <Card className="h-full bg-gradient-to-br from-blue-50 to-cyan-100 border-blue-200" data-testid="card-parents">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-blue-800">Parents</CardTitle>
                <Users className="h-4 w-4 text-blue-600" />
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
        component: <OnlinePresenceCard userRole={stats?.userRole || ''} schoolId={stats?.schoolId} />,
        gridClass: 'md:col-span-2 lg:col-span-2',
      },
      {
        id: 'active-students',
        title: 'Active Students',
        component: <ActiveStudentsChart userRole={stats?.userRole || ''} schoolId={stats?.schoolId} />,
        gridClass: 'md:col-span-2 lg:col-span-2',
      },
      {
        id: 'gender-ratio',
        title: 'Gender Ratio',
        component: <GenderRatioCard userRole={stats?.userRole || ''} schoolId={stats?.schoolId} />,
        gridClass: 'md:col-span-2 lg:col-span-2',
      }
    );

    // Always add Recent Activity card (show empty state if no activities)
    cards.push({
      id: 'recent-activity',
      title: 'Recent Activity',
      component: (
        <Card className="h-full" data-testid="card-recent-activity">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {activities && activities.length > 0 ? (
              <>
                {activities.slice(0, 5).map((activity) => (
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
                      {!['student', 'school', 'staff', 'parent'].includes(activity.type) && <TrendingUp className="w-4 h-4 text-white" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {activity.message}
                        {stats?.userRole === 'platform_admin' && activity.schoolName && (
                          <span className="text-gray-500"> at {activity.schoolName}</span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">{activity.timestamp}</p>
                    </div>
                  </div>
                ))}
                {activities.length > 5 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-4"
                    onClick={() => setLocation('/activity')}
                    data-testid="button-view-all-activity"
                  >
                    View All Activity
                    <ArrowRight className="ml-2 h-3 w-3" />
                  </Button>
                )}
              </>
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
      ),
      gridClass: 'md:col-span-2 lg:col-span-2',
    });

    return cards;
  };

  const defaultCards = createDashboardCards();
  const [cardOrder, setCardOrder] = useState<string[]>(
    customization?.cardOrder || defaultCards.map(card => card.id)
  );

  // Update card order when customization loads
  useEffect(() => {
    if (customization && customization.cardOrder.length > 0) {
      setCardOrder(customization.cardOrder);
    }
  }, [customization]);

  // Get sorted cards based on customization
  const sortedCards = useMemo(() => {
    if (!customization) return defaultCards;
    
    const hiddenCards = new Set(customization.hiddenCards || []);
    const visibleCards = defaultCards.filter(card => !hiddenCards.has(card.id));
    
    // Sort cards based on saved order
    return cardOrder
      .map(id => visibleCards.find(card => card.id === id))
      .filter(Boolean) as DashboardCard[];
  }, [defaultCards, cardOrder, customization]);

  // Drag handlers
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (over && active.id !== over.id) {
      const oldIndex = cardOrder.indexOf(active.id as string);
      const newIndex = cardOrder.indexOf(over.id as string);
      
      const newCardOrder = [...cardOrder];
      newCardOrder.splice(oldIndex, 1);
      newCardOrder.splice(newIndex, 0, active.id as string);
      
      setCardOrder(newCardOrder);
    }
    
    setActiveId(null);
  };

  // Save customization
  const handleSave = () => {
    saveCustomizationMutation.mutate({
      cardOrder,
      hiddenCards: customization?.hiddenCards || [],
    });
  };

  // Reset customization
  const handleReset = () => {
    resetCustomizationMutation.mutate();
  };

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  return (
    <section className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              {getWelcomeMessage()}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {isEditMode ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditMode(false)}
                  data-testid="button-cancel-edit"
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

        {/* Edit Mode Notice */}
        {isEditMode && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Info className="w-5 h-5 text-blue-600 mt-0.5" />
              <p className="text-blue-800 text-sm">
                You're in edit mode. Drag and drop the cards below to rearrange them. Click "Save" to keep your changes.
              </p>
            </div>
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
      </div>
    </section>
  );
}