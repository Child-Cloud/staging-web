import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Filter, Edit, Eye, Trash2, GraduationCap } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import AddSchoolModal from "@/components/modals/add-school-modal";
import type { School } from "@shared/schema";

export default function Schools() {
  const [searchTerm, setSearchTerm] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [timezoneFilter, setTimezoneFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const { toast } = useToast();

  const { data: schools = [], isLoading } = useQuery<School[]>({
    queryKey: ["/api/schools"],
  });

  const deleteSchoolMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/schools/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete school');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schools"] });
      toast({
        title: "Success",
        description: "School deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete school",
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

  if (isLoading) {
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
            <h2 className="text-3xl font-bold text-gray-900">Schools Management</h2>
            <p className="text-gray-600 mt-2">Manage educational institutions across the globe</p>
          </div>
          <Button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="w-4 h-4 mr-2" />
            Add School
          </Button>
        </div>

        {/* Filters and Search */}
        <Card className="mb-6">
          <CardContent className="p-4">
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
                    <TableHead>Address</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Timezone</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSchools.map((school) => (
                    <TableRow key={school.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="bg-blue-600 rounded-full w-10 h-10 flex items-center justify-content-center text-white font-bold">
                            {getSchoolInitials(school.name)}
                          </div>
                          <div>
                            <div className="font-semibold">{school.name}</div>
                            <small className="text-gray-500">ID: {school.id}</small>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{school.address}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                          {getCountryFlag(school.country)} {school.country}
                        </Badge>
                      </TableCell>
                      <TableCell>{school.timezone}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{school.email}</div>
                          <div className="text-gray-500">{school.phone}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-1">
                          <Button variant="outline" size="sm">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="sm">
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
      </div>

      <AddSchoolModal
        open={showAddModal}
        onOpenChange={setShowAddModal}
      />
    </section>
  );
}
