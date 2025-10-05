import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Users, GraduationCap, UserCheck, ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { School, Staff, Student, Parent } from "@shared/schema";
import { getStaffFullName, getStudentFullName, getParentFullName } from "@shared/schema";

interface SearchResult {
  type: 'school' | 'staff' | 'student' | 'parent';
  id: string;
  name: string;
  email?: string;
  school?: string;
  role?: string;
  item: any;
}

export default function SearchPage() {
  const [location, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Get initial search query from URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('q');
    if (query) {
      setSearchQuery(query);
      performSearch(query);
    }
  }, []);

  // Fetch all data for searching
  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools'],
    retry: false,
  });

  const { data: staff = [] } = useQuery<Staff[]>({
    queryKey: ['/api/staff'],
    retry: false,
  });

  const { data: students = [] } = useQuery<Student[]>({
    queryKey: ['/api/students'],
    retry: false,
  });

  const { data: parents = [] } = useQuery<Parent[]>({
    queryKey: ['/api/parents'],
    retry: false,
  });

  const performSearch = (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    const searchTerm = query.toLowerCase();
    const searchResults: SearchResult[] = [];

    // Search schools
    schools.forEach(school => {
      if (school.name.toLowerCase().includes(searchTerm) ||
          school.address?.toLowerCase().includes(searchTerm) ||
          school.country?.toLowerCase().includes(searchTerm)) {
        searchResults.push({
          type: 'school',
          id: school.id,
          name: school.name,
          school: `${school.address}, ${school.country}`,
          item: school
        });
      }
    });

    // Search staff
    staff.forEach(staffMember => {
      if (getStaffFullName(staffMember).toLowerCase().includes(searchTerm) ||
          staffMember.email.toLowerCase().includes(searchTerm) ||
          staffMember.role?.toLowerCase().includes(searchTerm)) {
        searchResults.push({
          type: 'staff',
          id: staffMember.id,
          name: getStaffFullName(staffMember),
          email: staffMember.email,
          role: staffMember.role,
          item: staffMember
        });
      }
    });

    // Search students
    students.forEach(student => {
      if ([student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ').toLowerCase().includes(searchTerm) ||
          student.className?.toLowerCase().includes(searchTerm) ||
          student.dateOfBirth?.toLowerCase().includes(searchTerm)) {
        searchResults.push({
          type: 'student',
          id: student.id,
          name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
          school: student.className,
          item: student
        });
      }
    });

    // Search parents
    parents.forEach(parent => {
      if (parent.name.toLowerCase().includes(searchTerm) ||
          parent.email.toLowerCase().includes(searchTerm) ||
          parent.phone?.toLowerCase().includes(searchTerm)) {
        searchResults.push({
          type: 'parent',
          id: parent.id,
          name: parent.name,
          email: parent.email,
          item: parent
        });
      }
    });

    setResults(searchResults);
    setIsSearching(false);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(searchQuery);
    // Update URL
    const newUrl = `/search?q=${encodeURIComponent(searchQuery)}`;
    window.history.pushState({}, '', newUrl);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'school': return <GraduationCap className="w-4 h-4" />;
      case 'staff': return <UserCheck className="w-4 h-4" />;
      case 'student': return <Users className="w-4 h-4" />;
      case 'parent': return <Users className="w-4 h-4" />;
      default: return <Search className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'school': return 'bg-blue-100 text-blue-800';
      case 'staff': return 'bg-green-100 text-green-800';
      case 'student': return 'bg-purple-100 text-purple-800';
      case 'parent': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          onClick={() => setLocation('/')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">Search Results</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Search All Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search schools, staff, students, parents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="search-page-input"
              />
            </div>
            <Button type="submit" disabled={isSearching}>
              {isSearching ? 'Searching...' : 'Search'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {searchQuery && (
        <Card>
          <CardHeader>
            <CardTitle>
              Search Results for "{searchQuery}" ({results.length} found)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {results.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>No results found for "{searchQuery}"</p>
                <p className="text-sm">Try searching with different keywords</p>
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((result, index) => (
                  <div 
                    key={`${result.type}-${result.id}-${index}`}
                    className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-gray-100 rounded-lg">
                          {getIcon(result.type)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-gray-900">{result.name}</h3>
                            <Badge className={getTypeColor(result.type)}>
                              {result.type.charAt(0).toUpperCase() + result.type.slice(1)}
                            </Badge>
                          </div>
                          {result.email && (
                            <p className="text-sm text-gray-600">{result.email}</p>
                          )}
                          {result.school && (
                            <p className="text-sm text-gray-500">{result.school}</p>
                          )}
                          {result.role && (
                            <p className="text-sm text-gray-500">Role: {result.role}</p>
                          )}
                        </div>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => {
                          // Navigate to the appropriate page based on type
                          switch (result.type) {
                            case 'school': setLocation('/schools'); break;
                            case 'staff': setLocation('/staff'); break;
                            case 'student': setLocation('/students'); break;
                            case 'parent': setLocation('/parents'); break;
                          }
                        }}
                      >
                        View Details
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}