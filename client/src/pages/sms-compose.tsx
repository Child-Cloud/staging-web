import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Send,
  Users,
  MessageSquare,
  CreditCard,
  AlertCircle,
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import type { User, Parent, Student, SmsTemplate, Staff, SchoolGroup } from "@shared/schema";

const smsComposeSchema = z.object({
  message: z.string()
    .min(1, "Message is required")
    .max(160, "Message must be 160 characters or less for single SMS"),
  recipientType: z.enum(["please_choose", "specific_class", "specific_group", "all_parents", "all_staff", "all_parents_staff"], {
    required_error: "Please select recipient type",
  }),
  recipients: z.array(z.string()).min(1, "At least one recipient is required"),
  selectedClasses: z.array(z.string()).optional(),
  selectedGroups: z.array(z.string()).optional(),
});

type SMSComposeData = z.infer<typeof smsComposeSchema>;

interface AccountBalance {
  balance: number;
  currency: string;
}

export default function SMSCompose() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showPreview, setShowPreview] = useState(false);
  const [estimatedCost, setEstimatedCost] = useState(0);

  // Get current user
  const { data: currentUser } = useQuery<User>({
    queryKey: ['/api/auth/me']
  });

  // Get parents for recipient selection
  const { data: parents = [] } = useQuery<Parent[]>({
    queryKey: ['/api/parents'],
    enabled: !!currentUser?.schoolId
  });

  // Get SMS templates
  const { data: smsTemplates = [] } = useQuery<SmsTemplate[]>({
    queryKey: ['/api/sms-templates', currentUser?.schoolId],
    enabled: !!currentUser?.schoolId
  });

  // Get account balance
  const { data: accountBalance } = useQuery<AccountBalance>({
    queryKey: ['/api/sms/balance'],
    enabled: !!currentUser?.schoolId
  });

  const form = useForm<SMSComposeData>({
    resolver: zodResolver(smsComposeSchema),
    defaultValues: {
      message: "",
      recipientType: "please_choose",
      recipients: [],
      selectedClasses: [],
      selectedGroups: [],
    },
  });

  // Watch form values for dynamic updates
  const watchMessage = form.watch("message");
  const watchRecipients = form.watch("recipients");
  const watchRecipientType = form.watch("recipientType");
  const watchSelectedClasses = form.watch("selectedClasses");
  const watchSelectedGroups = form.watch("selectedGroups");

  // Calculate character count and SMS parts
  const messageLength = watchMessage?.length || 0;
  const smsCount = Math.ceil(messageLength / 160) || 1;
  const isLongMessage = messageLength > 160;

  // Calculate estimated cost (assuming 1 credit per SMS part per recipient)
  const recipientCount = watchRecipients?.length || 0;
  const estimatedCredits = recipientCount * smsCount;

  // Send SMS mutation
  const sendSMSMutation = useMutation({
    mutationFn: async (data: SMSComposeData & { schoolId: string; senderId: string }) => {
      return await apiRequest("/api/sms", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "SMS sent successfully",
        description: "Your message has been sent to the selected recipients.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/sms'] });
      setLocation("/sms");
    },
    onError: (error: any) => {
      toast({
        title: "Failed to send SMS",
        description: error?.message || "An error occurred while sending the SMS.",
        variant: "destructive",
      });
    },
  });

  const handleSend = (data: SMSComposeData) => {
    if (!currentUser?.schoolId || !currentUser?.id) {
      toast({
        title: "Authentication error",
        description: "Please log in to send SMS messages.",
        variant: "destructive",
      });
      return;
    }

    // Map the new recipient types to the legacy format expected by backend
    let backendRecipientType = "parents";
    if (data.recipientType === "all_staff") {
      backendRecipientType = "staff";
    } else if (data.recipientType === "all_parents_staff") {
      backendRecipientType = "mixed";
    }

    const smsData = {
      ...data,
      recipientType: backendRecipientType,
      schoolId: currentUser.schoolId,
      senderId: currentUser.id,
    };

    sendSMSMutation.mutate(smsData);
  };

  const useTemplate = (template: SmsTemplate) => {
    form.setValue("message", template.message);
  };

  // Get students with group memberships for parent-child relationships and SMS targeting
  const { data: students = [] } = useQuery({
    queryKey: ['/api/sms/students-with-groups'],
    enabled: !!currentUser?.schoolId
  });

  // Get staff for recipient selection
  const { data: staff = [] } = useQuery<Staff[]>({
    queryKey: ['/api/staff'],
    enabled: !!currentUser?.schoolId
  });

  // Get groups for selection
  const { data: groups = [] } = useQuery<SchoolGroup[]>({
    queryKey: ['/api/groups'],
    enabled: !!currentUser?.schoolId
  });

  // Extract unique classrooms from students
  const classrooms = [...new Set(students.map(s => s.className).filter(Boolean))].map(className => ({ className }));

  const getAvailableRecipients = () => {
    const recipients: any[] = [];

    if (watchRecipientType === "all_parents") {
      // All active parents
      const parentRecipients = parents
        .filter(p => p.phone && p.status !== 'archived' && p.isActive === 1)
        .map(p => {
          const student = students.find(s => s.id === p.studentId);
          const parentName = [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'Unknown Parent';
          const studentName = student ? 
            [student.firstName, student.lastName].filter(Boolean).join(' ').trim() || 'Unknown Student' :
            'Unknown Student';
          
          return {
            id: p.id,
            name: parentName,
            contact: p.phone,
            type: "Parent",
            childName: studentName
          };
        });
      recipients.push(...parentRecipients);
    }

    if (watchRecipientType === "all_staff") {
      // All active staff
      const staffRecipients = staff
        .filter(s => s.phone && s.isActive === 1)
        .map(s => {
          const staffName = [s.firstName, s.lastName].filter(Boolean).join(' ').trim() || 'Unknown Staff';
          return {
            id: s.id,
            name: staffName,
            contact: s.phone,
            type: "Staff",
            role: s.role
          };
        });
      recipients.push(...staffRecipients);
    }

    if (watchRecipientType === "all_parents_staff") {
      // All active parents
      const parentRecipients = parents
        .filter(p => p.phone && p.status !== 'archived' && p.isActive === 1)
        .map(p => {
          const student = students.find(s => s.id === p.studentId);
          const parentName = [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'Unknown Parent';
          const studentName = student ? 
            [student.firstName, student.lastName].filter(Boolean).join(' ').trim() || 'Unknown Student' :
            'Unknown Student';
          
          return {
            id: p.id,
            name: parentName,
            contact: p.phone,
            type: "Parent",
            childName: studentName
          };
        });
      
      // All active staff
      const staffRecipients = staff
        .filter(s => s.phone && s.isActive === 1)
        .map(s => {
          const staffName = [s.firstName, s.lastName].filter(Boolean).join(' ').trim() || 'Unknown Staff';
          return {
            id: s.id,
            name: staffName,
            contact: s.phone,
            type: "Staff",
            role: s.role
          };
        });
      
      recipients.push(...parentRecipients, ...staffRecipients);
    }

    if (watchRecipientType === "specific_class" && watchSelectedClasses && watchSelectedClasses.length > 0) {
      // Parents of students in selected classes
      const classStudents = students.filter(s => watchSelectedClasses.includes(s.className));
      const classParents = parents
        .filter(p => p.phone && p.status !== 'archived' && p.isActive === 1 && 
          classStudents.some(s => s.id === p.studentId))
        .map(p => {
          const student = students.find(s => s.id === p.studentId);
          const parentName = [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'Unknown Parent';
          const studentName = student ? 
            [student.firstName, student.lastName].filter(Boolean).join(' ').trim() || 'Unknown Student' :
            'Unknown Student';
          
          return {
            id: p.id,
            name: parentName,
            contact: p.phone,
            type: "Parent",
            childName: studentName,
            className: student?.className
          };
        });
      recipients.push(...classParents);
    }

    if (watchRecipientType === "specific_group" && watchSelectedGroups && watchSelectedGroups.length > 0) {
      // Parents of students in selected groups
      const groupStudents = students.filter(s => 
        s.groups && s.groups.some(g => watchSelectedGroups.includes(g))
      );
      const groupParents = parents
        .filter(p => p.phone && p.status !== 'archived' && p.isActive === 1 && 
          groupStudents.some(s => s.id === p.studentId))
        .map(p => {
          const student = students.find(s => s.id === p.studentId);
          const parentName = [p.firstName, p.lastName].filter(Boolean).join(' ').trim() || 'Unknown Parent';
          const studentName = student ? 
            [student.firstName, student.lastName].filter(Boolean).join(' ').trim() || 'Unknown Student' :
            'Unknown Student';
          
          return {
            id: p.id,
            name: parentName,
            contact: p.phone,
            type: "Parent",
            childName: studentName,
            groups: student?.groups
          };
        });
      recipients.push(...groupParents);
    }

    return recipients;
  };

  const availableRecipients = getAvailableRecipients();

  // Auto-select all recipients for bulk options - only when type changes
  useEffect(() => {
    if (watchRecipientType === "all_parents" || watchRecipientType === "all_staff" || watchRecipientType === "all_parents_staff") {
      const allIds = availableRecipients.map(r => r.id);
      form.setValue("recipients", allIds);
    }
  }, [watchRecipientType, form]);

  // Auto-select recipients when class/group selections change - only when selections change
  useEffect(() => {
    if (watchRecipientType === "specific_class" || watchRecipientType === "specific_group") {
      const allIds = availableRecipients.map(r => r.id);
      form.setValue("recipients", allIds);
    }
  }, [watchSelectedClasses, watchSelectedGroups, watchRecipientType, form]);

  const toggleRecipient = (recipientId: string) => {
    const currentRecipients = form.getValues("recipients");
    const isSelected = currentRecipients.includes(recipientId);
    
    if (isSelected) {
      form.setValue(
        "recipients",
        currentRecipients.filter(id => id !== recipientId)
      );
    } else {
      form.setValue("recipients", [...currentRecipients, recipientId]);
    }
  };

  const selectAllRecipients = () => {
    const currentRecipients = getAvailableRecipients();
    const recipientIds = currentRecipients.map(r => r.id);
    form.setValue("recipients", recipientIds);
  };

  const clearAllRecipients = () => {
    form.setValue("recipients", []);
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/sms")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to SMS
        </Button>
        
        <div>
          <h1 className="text-3xl font-bold">Compose SMS</h1>
          <p className="text-muted-foreground">
            Send instant messages to parents and staff
          </p>
        </div>
      </div>

      {/* Account Balance */}
      {accountBalance && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-green-600" />
                <span className="font-medium">Account Balance:</span>
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  {accountBalance.balance} credits
                </Badge>
              </div>
              {estimatedCredits > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Estimated cost:</span>
                  <Badge 
                    variant="outline" 
                    className={estimatedCredits > accountBalance.balance 
                      ? "bg-red-50 text-red-700 border-red-200" 
                      : "bg-blue-50 text-blue-700 border-blue-200"
                    }
                  >
                    {estimatedCredits} credits
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SMS Compose Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Compose Message
              </CardTitle>
              <CardDescription>
                Create and send SMS messages to your school community
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSend)} className="space-y-6">
                  {/* Recipient Type */}
                  <FormField
                    control={form.control}
                    name="recipientType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Recipient Type</FormLabel>
                        <Select onValueChange={(value) => {
                          field.onChange(value);
                          // Clear selections when type changes
                          form.setValue("recipients", []);
                          form.setValue("selectedClasses", []);
                          form.setValue("selectedGroups", []);
                        }} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select recipient type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="please_choose">Please Choose</SelectItem>
                            <SelectItem value="specific_class">A specific Class</SelectItem>
                            <SelectItem value="specific_group">A specific Group</SelectItem>
                            <SelectItem value="all_parents">All Parents (whole school)</SelectItem>
                            <SelectItem value="all_staff">All Staff</SelectItem>
                            <SelectItem value="all_parents_staff">All Parents & Staff (Whole school)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Class Selection - Show when "specific_class" is selected */}
                  {watchRecipientType === "specific_class" && (
                    <FormField
                      control={form.control}
                      name="selectedClasses"
                      render={() => (
                        <FormItem>
                          <FormLabel>Select Classes</FormLabel>
                          <FormDescription>
                            Choose one or more classes to send SMS to their parents
                          </FormDescription>
                          <div className="border rounded-lg p-4 max-h-48 overflow-y-auto space-y-3">
                            {classrooms.length === 0 ? (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                No classes found
                              </p>
                            ) : (
                              classrooms.map((classroom) => (
                                <div key={classroom.className} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`class-${classroom.className}`}
                                    checked={watchSelectedClasses?.includes(classroom.className) || false}
                                    onCheckedChange={(checked) => {
                                      const current = form.getValues("selectedClasses") || [];
                                      if (checked) {
                                        form.setValue("selectedClasses", [...current, classroom.className]);
                                      } else {
                                        form.setValue("selectedClasses", current.filter(c => c !== classroom.className));
                                      }
                                      // Clear individual recipients when classes change
                                      form.setValue("recipients", []);
                                    }}
                                  />
                                  <label
                                    htmlFor={`class-${classroom.className}`}
                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                  >
                                    {classroom.className}
                                  </label>
                                </div>
                              ))
                            )}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Group Selection - Show when "specific_group" is selected */}
                  {watchRecipientType === "specific_group" && (
                    <FormField
                      control={form.control}
                      name="selectedGroups"
                      render={() => (
                        <FormItem>
                          <FormLabel>Select Groups</FormLabel>
                          <FormDescription>
                            Choose one or more groups to send SMS to their members' parents
                          </FormDescription>
                          <div className="border rounded-lg p-4 max-h-48 overflow-y-auto space-y-3">
                            {groups.length === 0 ? (
                              <p className="text-sm text-muted-foreground text-center py-4">
                                No groups found
                              </p>
                            ) : (
                              groups.map((group) => (
                                <div key={group.id} className="flex items-center space-x-2">
                                  <Checkbox
                                    id={`group-${group.id}`}
                                    checked={watchSelectedGroups?.includes(group.id) || false}
                                    onCheckedChange={(checked) => {
                                      const current = form.getValues("selectedGroups") || [];
                                      if (checked) {
                                        form.setValue("selectedGroups", [...current, group.id]);
                                      } else {
                                        form.setValue("selectedGroups", current.filter(g => g !== group.id));
                                      }
                                      // Clear individual recipients when groups change
                                      form.setValue("recipients", []);
                                    }}
                                  />
                                  <label
                                    htmlFor={`group-${group.id}`}
                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                                  >
                                    {group.name}
                                  </label>
                                </div>
                              ))
                            )}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Message */}
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            placeholder="Type your message here..."
                            className="min-h-[120px] resize-none"
                            maxLength={320}
                          />
                        </FormControl>
                        <FormDescription className="flex items-center justify-between">
                          <span>
                            {messageLength}/160 characters
                            {isLongMessage && (
                              <span className="ml-2 text-amber-600">
                                ({smsCount} SMS parts)
                              </span>
                            )}
                          </span>
                          {isLongMessage && (
                            <div className="flex items-center gap-1 text-amber-600">
                              <AlertCircle className="h-4 w-4" />
                              <span className="text-sm">Long message will incur additional costs</span>
                            </div>
                          )}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Recipients - Only show when recipient type is not "please_choose" */}
                  {watchRecipientType !== "please_choose" && (
                    <FormField
                      control={form.control}
                      name="recipients"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Recipients ({recipientCount} selected)</FormLabel>
                        
                        <div className="flex gap-2 mb-3">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              selectAllRecipients();
                            }}
                          >
                            Select All
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              clearAllRecipients();
                            }}
                          >
                            Clear All
                          </Button>
                        </div>

                        <div className="border rounded-lg p-4 max-h-64 overflow-y-auto space-y-2">
                          {availableRecipients.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-4">
                              No recipients available for the selected type
                            </p>
                          ) : (
                            availableRecipients.map((recipient) => (
                              <div
                                key={recipient.id}
                                className={`flex items-center justify-between p-2 rounded cursor-pointer transition-colors ${
                                  watchRecipients.includes(recipient.id)
                                    ? "bg-blue-50 border border-blue-200"
                                    : "hover:bg-gray-50"
                                }`}
                                onClick={() => toggleRecipient(recipient.id)}
                              >
                                <div>
                                  <p className="font-medium text-sm">{recipient.name}</p>
                                  {recipient.childName && (
                                    <p className="text-xs text-blue-600 font-medium">Child: {recipient.childName}</p>
                                  )}
                                  {recipient.role && (
                                    <p className="text-xs text-green-600 font-medium">Role: {recipient.role}</p>
                                  )}
                                  <p className="text-xs text-muted-foreground">{recipient.contact}</p>
                                </div>
                                <Badge
                                  variant={watchRecipients.includes(recipient.id) ? "default" : "outline"}
                                  className="text-xs"
                                >
                                  {recipient.type}
                                </Badge>
                              </div>
                            ))
                          )}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  )}

                  <Separator />

                  {/* Send Button */}
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-muted-foreground">
                      {recipientCount > 0 && (
                        <>
                          Sending to {recipientCount} recipient{recipientCount !== 1 ? 's' : ''}
                          {estimatedCredits > 0 && ` • ${estimatedCredits} credits estimated`}
                        </>
                      )}
                    </div>
                    
                    <Button
                      type="submit"
                      disabled={sendSMSMutation.isPending || recipientCount === 0 || !watchMessage.trim()}
                      className="min-w-[120px]"
                    >
                      {sendSMSMutation.isPending ? (
                        "Sending..."
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          Send SMS
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        {/* SMS Templates Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Templates</CardTitle>
              <CardDescription>
                Click to use a pre-written message template
              </CardDescription>
            </CardHeader>
            <CardContent>
              {smsTemplates.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No templates available
                </p>
              ) : (
                <div className="space-y-3">
                  {smsTemplates.slice(0, 5).map((template) => (
                    <div
                      key={template.id}
                      className="p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => useTemplate(template)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-sm">{template.name}</h4>
                        <Badge variant="outline" className="text-xs">
                          {template.category}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {template.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}