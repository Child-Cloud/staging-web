import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Cake, Calendar as CalendarIcon, TableIcon, Search, Gift, Users, GraduationCap } from "lucide-react";
import { format, parseISO, isSameDay, addDays, differenceInYears } from "date-fns";

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  className: string;
  photoUrl?: string;
}

interface Staff {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  jobTitle: string;
  photoUrl?: string;
}

interface BirthdayPerson {
  id: string;
  name: string;
  dateOfBirth: string;
  type: 'student' | 'staff';
  age: number;
  turningAge: number;
  room?: string;
  photoUrl?: string;
}

export default function Birthdays() {
  const [selectedTab, setSelectedTab] = useState<'students' | 'staff'>('students');
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('all');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Fetch students data
  const { data: students = [], isLoading: studentsLoading } = useQuery<Student[]>({
    queryKey: ['/api/students'],
  });

  // Fetch staff data  
  const { data: staff = [], isLoading: staffLoading } = useQuery<Staff[]>({
    queryKey: ['/api/staff'],
  });

  // Calculate age and upcoming birthdays
  const calculateAge = (dateOfBirth: string): number => {
    return differenceInYears(new Date(), parseISO(dateOfBirth));
  };

  const calculateTurningAge = (dateOfBirth: string): number => {
    const today = new Date();
    const birthDate = parseISO(dateOfBirth);
    const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
    
    if (thisYearBirthday < today) {
      return differenceInYears(new Date(today.getFullYear() + 1, birthDate.getMonth(), birthDate.getDate()), birthDate);
    }
    return differenceInYears(thisYearBirthday, birthDate);
  };

  // Transform data for birthday display
  const transformToBirthdayPeople = (people: (Student | Staff)[], type: 'student' | 'staff'): BirthdayPerson[] => {
    return people
      .filter(person => person.dateOfBirth)
      .map(person => ({
        id: person.id,
        name: `${person.firstName} ${person.lastName}`,
        dateOfBirth: person.dateOfBirth,
        type,
        age: calculateAge(person.dateOfBirth),
        turningAge: calculateTurningAge(person.dateOfBirth),
        room: type === 'student' ? (person as Student).className : (person as Staff).jobTitle,
        photoUrl: person.photoUrl,
      }));
  };

  const studentBirthdays = transformToBirthdayPeople(students, 'student');
  const staffBirthdays = transformToBirthdayPeople(staff, 'staff');
  
  const currentBirthdays = selectedTab === 'students' ? studentBirthdays : staffBirthdays;

  // Filter birthdays based on search and room
  const filteredBirthdays = currentBirthdays.filter(person => {
    const matchesSearch = person.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRoom = selectedRoom === 'all' || person.room === selectedRoom;
    return matchesSearch && matchesRoom;
  });

  // Get birthdays for selected date
  const birthdaysOnDate = filteredBirthdays.filter(person => {
    const birthDate = parseISO(person.dateOfBirth);
    return birthDate.getMonth() === selectedDate.getMonth() && 
           birthDate.getDate() === selectedDate.getDate();
  });

  // Get upcoming birthdays (next 30 days)
  const upcomingBirthdays = filteredBirthdays
    .filter(person => {
      const birthDate = parseISO(person.dateOfBirth);
      const thisYearBirthday = new Date(new Date().getFullYear(), birthDate.getMonth(), birthDate.getDate());
      const nextYearBirthday = new Date(new Date().getFullYear() + 1, birthDate.getMonth(), birthDate.getDate());
      
      const relevant = thisYearBirthday >= new Date() ? thisYearBirthday : nextYearBirthday;
      return relevant <= addDays(new Date(), 30);
    })
    .sort((a, b) => {
      const aDate = parseISO(a.dateOfBirth);
      const bDate = parseISO(b.dateOfBirth);
      const aThisYear = new Date(new Date().getFullYear(), aDate.getMonth(), aDate.getDate());
      const bThisYear = new Date(new Date().getFullYear(), bDate.getMonth(), bDate.getDate());
      
      const aRelevant = aThisYear >= new Date() ? aThisYear : new Date(new Date().getFullYear() + 1, aDate.getMonth(), aDate.getDate());
      const bRelevant = bThisYear >= new Date() ? bThisYear : new Date(new Date().getFullYear() + 1, bDate.getMonth(), bDate.getDate());
      
      return aRelevant.getTime() - bRelevant.getTime();
    });

  // Get unique rooms for filtering
  const rooms = ['all', ...Array.from(new Set(currentBirthdays.map(p => p.room).filter(Boolean) as string[]))];

  // Check if a date has birthdays
  const dateHasBirthdays = (date: Date) => {
    return currentBirthdays.some(person => {
      const birthDate = parseISO(person.dateOfBirth);
      return birthDate.getMonth() === date.getMonth() && 
             birthDate.getDate() === date.getDate();
    });
  };

  return (
    <div className="space-y-6" data-testid="page-birthdays">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-pink-100 rounded-lg dark:bg-pink-900">
            <Cake className="h-6 w-6 text-pink-600 dark:text-pink-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Birthdays</h1>
            <p className="text-muted-foreground">
              Celebrate special days with your school community
            </p>
          </div>
        </div>
        
        {/* View Toggle */}
        <div className="flex items-center space-x-2">
          <Button
            variant={viewMode === 'calendar' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('calendar')}
            data-testid="button-calendar-view"
          >
            <CalendarIcon className="h-4 w-4 mr-2" />
            Calendar
          </Button>
          <Button
            variant={viewMode === 'table' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('table')}
            data-testid="button-table-view"
          >
            <TableIcon className="h-4 w-4 mr-2" />
            Table
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Gift className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">This Month</p>
                <p className="text-2xl font-bold">
                  {currentBirthdays.filter(p => {
                    const birthDate = parseISO(p.dateOfBirth);
                    return birthDate.getMonth() === new Date().getMonth();
                  }).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Cake className="h-8 w-8 text-pink-500" />
              <div>
                <p className="text-sm text-muted-foreground">Today</p>
                <p className="text-2xl font-bold">
                  {currentBirthdays.filter(p => {
                    const birthDate = parseISO(p.dateOfBirth);
                    const today = new Date();
                    return birthDate.getMonth() === today.getMonth() && 
                           birthDate.getDate() === today.getDate();
                  }).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <Users className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Next 7 Days</p>
                <p className="text-2xl font-bold">
                  {upcomingBirthdays.filter(p => {
                    const birthDate = parseISO(p.dateOfBirth);
                    const thisYearBirthday = new Date(new Date().getFullYear(), birthDate.getMonth(), birthDate.getDate());
                    const nextYearBirthday = new Date(new Date().getFullYear() + 1, birthDate.getMonth(), birthDate.getDate());
                    
                    const relevant = thisYearBirthday >= new Date() ? thisYearBirthday : nextYearBirthday;
                    return relevant <= addDays(new Date(), 7);
                  }).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={selectedTab} onValueChange={(value) => setSelectedTab(value as 'students' | 'staff')}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="students" className="flex items-center space-x-2" data-testid="tab-students">
            <GraduationCap className="h-4 w-4" />
            <span>Students</span>
            <Badge variant="secondary">{studentBirthdays.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="staff" className="flex items-center space-x-2" data-testid="tab-staff">
            <Users className="h-4 w-4" />
            <span>Staff</span>
            <Badge variant="secondary">{staffBirthdays.length}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="students" className="space-y-6">
          <BirthdayContent 
            birthdays={studentBirthdays}
            viewMode={viewMode}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedRoom={selectedRoom}
            setSelectedRoom={setSelectedRoom}
            rooms={rooms}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            birthdaysOnDate={birthdaysOnDate}
            upcomingBirthdays={upcomingBirthdays}
            dateHasBirthdays={dateHasBirthdays}
            type="student"
          />
        </TabsContent>

        <TabsContent value="staff" className="space-y-6">
          <BirthdayContent 
            birthdays={staffBirthdays}
            viewMode={viewMode}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedRoom={selectedRoom}
            setSelectedRoom={setSelectedRoom}
            rooms={rooms}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            birthdaysOnDate={birthdaysOnDate}
            upcomingBirthdays={upcomingBirthdays}
            dateHasBirthdays={dateHasBirthdays}
            type="staff"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Separate component for birthday content to avoid repetition
interface BirthdayContentProps {
  birthdays: BirthdayPerson[];
  viewMode: 'calendar' | 'table';
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedRoom: string;
  setSelectedRoom: (room: string) => void;
  rooms: string[];
  selectedDate: Date;
  setSelectedDate: (date: Date) => void;
  birthdaysOnDate: BirthdayPerson[];
  upcomingBirthdays: BirthdayPerson[];
  dateHasBirthdays: (date: Date) => boolean;
  type: 'student' | 'staff';
}

function BirthdayContent({
  birthdays,
  viewMode,
  searchTerm,
  setSearchTerm,
  selectedRoom,
  setSelectedRoom,
  rooms,
  selectedDate,
  setSelectedDate,
  birthdaysOnDate,
  upcomingBirthdays,
  dateHasBirthdays,
  type
}: BirthdayContentProps) {
  // Filter birthdays based on search and room
  const filteredBirthdays = birthdays.filter(person => {
    const matchesSearch = person.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRoom = selectedRoom === 'all' || person.room === selectedRoom;
    return matchesSearch && matchesRoom;
  });

  return (
    <>
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={`Search ${type}s by name...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-birthday-search"
            />
          </div>
        </div>
        <Select value={selectedRoom} onValueChange={setSelectedRoom}>
          <SelectTrigger className="w-full sm:w-48" data-testid="select-room-filter">
            <SelectValue placeholder={`Filter by ${type === 'student' ? 'class' : 'department'}`} />
          </SelectTrigger>
          <SelectContent>
            {rooms.map(room => (
              <SelectItem key={room} value={room}>
                {room === 'all' ? `All ${type === 'student' ? 'Classes' : 'Departments'}` : room}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Birthday Calendar</CardTitle>
            </CardHeader>
            <CardContent>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                modifiers={{
                  birthday: (date) => dateHasBirthdays(date)
                }}
                modifiersStyles={{
                  birthday: { 
                    backgroundColor: 'rgb(236 72 153)', 
                    color: 'white',
                    fontWeight: 'bold'
                  }
                }}
                className="rounded-md border"
                data-testid="birthday-calendar"
              />
              <div className="mt-4 flex items-center text-sm text-muted-foreground">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-pink-500 rounded"></div>
                  <span>Days with birthdays</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Selected Date Birthdays */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {format(selectedDate, 'MMMM d')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {birthdaysOnDate.length > 0 ? (
                  <div className="space-y-3">
                    {birthdaysOnDate.map(person => (
                      <div key={person.id} className="flex items-center space-x-3 p-2 rounded-lg bg-muted/50">
                        <div className="flex-shrink-0">
                          {person.photoUrl ? (
                            <img
                              src={person.photoUrl}
                              alt={person.name}
                              className="w-8 h-8 rounded-full"
                            />
                          ) : (
                            <div className="w-8 h-8 bg-gradient-to-r from-pink-400 to-pink-600 rounded-full flex items-center justify-center">
                              <Cake className="w-4 h-4 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{person.name}</p>
                          <p className="text-xs text-muted-foreground">Turning {person.turningAge}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No birthdays on this date</p>
                )}
              </CardContent>
            </Card>

            {/* Upcoming Birthdays */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Upcoming Birthdays</CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingBirthdays.slice(0, 5).length > 0 ? (
                  <div className="space-y-3">
                    {upcomingBirthdays.slice(0, 5).map(person => {
                      const birthDate = parseISO(person.dateOfBirth);
                      const thisYearBirthday = new Date(new Date().getFullYear(), birthDate.getMonth(), birthDate.getDate());
                      const nextYearBirthday = new Date(new Date().getFullYear() + 1, birthDate.getMonth(), birthDate.getDate());
                      const relevantDate = thisYearBirthday >= new Date() ? thisYearBirthday : nextYearBirthday;
                      
                      return (
                        <div key={person.id} className="flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/50">
                          <div className="flex-shrink-0">
                            {person.photoUrl ? (
                              <img
                                src={person.photoUrl}
                                alt={person.name}
                                className="w-8 h-8 rounded-full"
                              />
                            ) : (
                              <div className="w-8 h-8 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
                                <Gift className="w-4 h-4 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{person.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {format(relevantDate, 'MMM d')} - Turning {person.turningAge}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No upcoming birthdays</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Birthday List</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead>Birthday</TableHead>
                  <TableHead>{type === 'student' ? 'Class' : 'Department'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBirthdays
                  .sort((a, b) => {
                    const aDate = parseISO(a.dateOfBirth);
                    const bDate = parseISO(b.dateOfBirth);
                    return aDate.getMonth() - bDate.getMonth() || aDate.getDate() - bDate.getDate();
                  })
                  .map(person => (
                    <TableRow key={person.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {person.photoUrl ? (
                              <img
                                src={person.photoUrl}
                                alt={person.name}
                                className="w-8 h-8 rounded-full"
                              />
                            ) : (
                              <div className="w-8 h-8 bg-gradient-to-r from-pink-400 to-pink-600 rounded-full flex items-center justify-center">
                                <Cake className="w-4 h-4 text-white" />
                              </div>
                            )}
                          </div>
                          <span className="font-medium">{person.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{person.age} years</TableCell>
                      <TableCell>{format(parseISO(person.dateOfBirth), 'MMM d')}</TableCell>
                      <TableCell>{person.room}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  );
}