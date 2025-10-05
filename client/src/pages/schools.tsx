import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Search, Filter, Edit, Eye, Trash2, GraduationCap, Building2, Link, Users } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AddSchoolModal from "@/components/modals/add-school-modal";
import EditSchoolModal from "@/components/modals/edit-school-modal";
import ViewSchoolModal from "@/components/modals/view-school-modal";
import type { School, SchoolGroup } from "@shared/schema";

export default function Schools() {
  const [searchTerm, setSearchTerm] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [timezoneFilter, setTimezoneFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTab, setActiveTab] = useState("schools");
  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [viewingSchool, setViewingSchool] = useState<School | null>(null);
  const { toast } = useToast();

  const { data: schools = [], isLoading: schoolsLoading } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const { data: schoolGroups = [], isLoading: groupsLoading } = useQuery<SchoolGroup[]>({
    queryKey: ["/api/school-groups"],
    retry: false, // Some users may not have access to school groups
  });

  const { data: currentUser } = useQuery({
    queryKey: ["/api/auth/me"],
  });

  const isPlatformAdmin = (currentUser as any)?.role === 'platform_admin';

  const deleteSchoolMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/schools/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const errorData = await parseJsonSafe(response);
        throw new Error(errorData.message || 'Failed to delete school');
      }
      return await parseJsonSafe(response);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/schools"] });
      toast({
        title: "Success",
        description: data?.message || "School deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete school",
        variant: "destructive",
      });
    },
  });

  const filteredSchools = schools.filter(school => {
    const matchesSearch = school.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          school.address.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCountry = !countryFilter || countryFilter === "all" || school.country === countryFilter;
    const matchesTimezone = !timezoneFilter || timezoneFilter === "all" || school.timezone === timezoneFilter;
    
    return matchesSearch && matchesCountry && matchesTimezone;
  });

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this school?')) {
      deleteSchoolMutation.mutate(id);
    }
  };

  const handleEdit = (school: School) => {
    setEditingSchool(school);
  };

  const handleView = (school: School) => {
    setViewingSchool(school);
  };

  const getCountryFlag = (country: string) => {
    const flags: Record<string, string> = {
      'United Kingdom': '🇬🇧',
      'Australia': '🇦🇺',
      'Canada': '🇨🇦',
      'New Zealand': '🇳🇿',
    };
    return flags[country] || '🏫';
  };

  const getSchoolInitials = (name: string) => {
    return name.split(' ').map(word => word[0]).join('').substring(0, 2).toUpperCase();
  };

  const getSchoolsWithGroupInfo = () => {
    return schools.map(school => ({
      ...school,
      groupName: school.groupId ? schoolGroups.find(g => g.id === school.groupId)?.name : null
    }));
  };

  if (schoolsLoading || groupsLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-48"></div>
          <div className="h-64 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <section className="p-6">
      <div className="container-fluid">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              {isPlatformAdmin ? "Multi-Campus Management" : "Schools Management"}
            </h2>
            <p className="text-gray-600 mt-2">
              {isPlatformAdmin 
                ? "Manage school groups and campuses across the globe" 
                : "Manage educational institutions and campus switching"}
            </p>
          </div>
          <div className="flex gap-2">
            {isPlatformAdmin && (
              <Button 
                onClick={() => {/* TODO: Add school group modal */}} 
                variant="outline"
                className="bg-green-600 hover:bg-green-700 text-white border-green-600"
              >
                <Building2 className="w-4 h-4 mr-2" />
                Add Group
              </Button>
            )}
            <Button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Add School
            </Button>
          </div>
        </div>

        <Tabs defaultValue="schools" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="schools" className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              Schools & Campuses
            </TabsTrigger>
            {isPlatformAdmin && (
              <TabsTrigger value="groups" className="flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                School Groups
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="schools" className="space-y-6">
            {/* Filters and Search */}
            <Card className="mb-6">
              <CardContent className="p-4">
{isPlatformAdmin ? (
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        type="text"
                        placeholder="Search schools..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    
                    <Select value={countryFilter} onValueChange={setCountryFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Countries" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Countries</SelectItem>
                        <SelectItem value="United Kingdom">United Kingdom</SelectItem>
                        <SelectItem value="Australia">Australia</SelectItem>
                        <SelectItem value="Canada">Canada</SelectItem>
                        <SelectItem value="New Zealand">New Zealand</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select value={timezoneFilter} onValueChange={setTimezoneFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Timezones" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Timezones</SelectItem>
                        <SelectItem value="GMT+0">GMT</SelectItem>
                        <SelectItem value="AEST">AEST</SelectItem>
                        <SelectItem value="EST">EST</SelectItem>
                      </SelectContent>
                    </Select>

                    <Button variant="outline" className="w-full">
                      <Filter className="w-4 h-4 mr-2" />
                      Filter
                    </Button>

                    <Button variant="outline" className="w-full">
                      Export
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        type="text"
                        placeholder="Search schools..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>

                    <Button variant="outline" className="w-full">
                      <Filter className="w-4 h-4 mr-2" />
                      Filter
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Schools Table */}
            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>School Name</TableHead>
                        <TableHead>Group</TableHead>
                        <TableHead>Address</TableHead>
                        <TableHead>Country</TableHead>
                        <TableHead>Campus</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getSchoolsWithGroupInfo().filter(school => {
                        const matchesSearch = school.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                              school.address.toLowerCase().includes(searchTerm.toLowerCase());
                        const matchesCountry = !countryFilter || countryFilter === "all" || school.country === countryFilter;
                        const matchesTimezone = !timezoneFilter || timezoneFilter === "all" || school.timezone === timezoneFilter;
                        return matchesSearch && matchesCountry && matchesTimezone;
                      }).map((school) => (
                        <TableRow key={school.id}>
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              <div className="bg-blue-600 rounded-full w-10 h-10 flex items-center justify-center text-white font-bold">
                                {getSchoolInitials(school.name)}
                              </div>
                              <div>
                                <div className="font-semibold">{school.name}</div>
                                {school.isMainCampus && (
                                  <Badge variant="default" className="text-xs mt-1">Main Campus</Badge>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {school.groupName ? (
                              <Badge variant="secondary" className="bg-green-100 text-green-800">
                                <Building2 className="w-3 h-3 mr-1" />
                                {school.groupName}
                              </Badge>
                            ) : (
                              <span className="text-gray-400">Independent</span>
                            )}
                          </TableCell>
                          <TableCell>{school.address}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                              {getCountryFlag(school.country)} {school.country}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {school.campusCode && (
                                <Badge variant="outline" className="text-xs">
                                  {school.campusCode}
                                </Badge>
                              )}
                              <div className="text-gray-500 mt-1">{school.timezone}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-1">
                              {isPlatformAdmin && (
                                <Button variant="outline" size="sm" title="Link to Group">
                                  <Link className="w-4 h-4" />
                                </Button>
                              )}
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleEdit(school)}
                                title="Edit School"
                                data-testid={`button-edit-school-${school.id}`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleView(school)}
                                title="View School Details"
                                data-testid={`button-view-school-${school.id}`}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleDelete(school.id)}
                                className="text-red-600 hover:text-red-800"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {filteredSchools.length === 0 && (
              <div className="text-center py-12">
                <GraduationCap className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No schools found</h3>
                <p className="text-gray-500">Try adjusting your search criteria or add a new school.</p>
              </div>
            )}
          </TabsContent>

          {isPlatformAdmin && (
            <TabsContent value="groups" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="w-5 h-5" />
                    School Groups
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4">
                    {schoolGroups.map((group) => (
                      <Card key={group.id} className="border-l-4 border-l-green-500">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="font-semibold text-lg">{group.name}</h4>
                              {group.description && (
                                <p className="text-gray-600 mt-1">{group.description}</p>
                              )}
                              {group.parentCompany && (
                                <Badge variant="outline" className="mt-2">
                                  {group.parentCompany}
                                </Badge>
                              )}
                              <div className="flex items-center gap-2 mt-3">
                                <Users className="w-4 h-4 text-gray-500" />
                                <span className="text-sm text-gray-600">
                                  {schools.filter(s => s.groupId === group.id).length} schools
                                </span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm">
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button variant="outline" size="sm" className="text-red-600 hover:text-red-800">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                    {schoolGroups.length === 0 && (
                      <div className="text-center py-12">
                        <Building2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-600 mb-2">No school groups</h3>
                        <p className="text-gray-500">Create your first school group to manage multiple campuses.</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        <AddSchoolModal
          open={showAddModal}
          onOpenChange={setShowAddModal}
        />

        {editingSchool && (
          <EditSchoolModal
            school={editingSchool}
            isOpen={!!editingSchool}
            onClose={() => setEditingSchool(null)}
          />
        )}

        {viewingSchool && (
          <ViewSchoolModal
            school={viewingSchool}
            isOpen={!!viewingSchool}
            onClose={() => setViewingSchool(null)}
          />
        )}
      </div>
    </section>
  );
}
