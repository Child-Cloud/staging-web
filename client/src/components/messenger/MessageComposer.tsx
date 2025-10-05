import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Send, Users, GraduationCap, Building, UserCheck, X } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface MessageTarget {
  type: 'user' | 'role' | 'school' | 'class';
  id: string;
  label: string;
}

export function MessageComposer() {
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [targets, setTargets] = useState<MessageTarget[]>([]);
  const [targetType, setTargetType] = useState<string>("");
  const [targetId, setTargetId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const targetOptions = {
    role: [
      { id: 'teacher', label: 'All Teachers' },
      { id: 'parent', label: 'All Parents' },
      { id: 'Administrator', label: 'Administrators' },
    ],
    class: [
      { id: 'Grade 1A', label: 'Grade 1A' },
      { id: 'Grade 1B', label: 'Grade 1B' },
      { id: 'Grade 2A', label: 'Grade 2A' },
      { id: 'Grade 2B', label: 'Grade 2B' },
    ],
    school: [
      { id: 'all', label: 'Entire School' },
    ]
  };

  const addTarget = () => {
    if (!targetType || !targetId) return;
    
    const options = targetOptions[targetType as keyof typeof targetOptions] || [];
    const option = options.find(opt => opt.id === targetId);
    
    if (option && !targets.find(t => t.type === targetType && t.id === targetId)) {
      setTargets([...targets, {
        type: targetType as MessageTarget['type'],
        id: targetId,
        label: option.label
      }]);
      setTargetType("");
      setTargetId("");
    }
  };

  const removeTarget = (index: number) => {
    setTargets(targets.filter((_, i) => i !== index));
  };

  const sendMessage = async () => {
    if (!message.trim() || targets.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please add a message and at least one target.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Send to each target
      for (const target of targets) {
        await apiRequest('/api/notifications/broadcast', {
          method: 'POST',
          body: JSON.stringify({
            title: subject || 'School Notification',
            body: message,
            target: {
              type: target.type,
              id: target.id,
            }
          }),
        });
      }

      toast({
        title: "✅ Message Sent Successfully!",
        description: `Push notification delivered to ${targets.map(t => t.label).join(', ')}`,
      });

      // Reset form
      setMessage("");
      setSubject("");
      setTargets([]);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getTargetIcon = (type: string) => {
    switch (type) {
      case 'role': return <Users className="h-3 w-3" />;
      case 'class': return <GraduationCap className="h-3 w-3" />;
      case 'school': return <Building className="h-3 w-3" />;
      default: return <UserCheck className="h-3 w-3" />;
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Send className="h-5 w-5" />
          Send Notification
        </CardTitle>
        <CardDescription>
          Send targeted notifications to parents, staff, classes, or the entire school
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Subject */}
        <div className="space-y-2">
          <Label htmlFor="subject">Subject (Optional)</Label>
          <input
            id="subject"
            type="text"
            placeholder="Enter notification subject..."
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid="input-subject"
          />
        </div>

        {/* Message */}
        <div className="space-y-2">
          <Label htmlFor="message">Message *</Label>
          <Textarea
            id="message"
            placeholder="Enter your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            data-testid="textarea-message"
          />
        </div>

        {/* Target Selection */}
        <div className="space-y-4">
          <Label>Select Recipients</Label>
          
          <div className="flex gap-2">
            <Select value={targetType} onValueChange={setTargetType}>
              <SelectTrigger className="w-[180px]" data-testid="select-target-type">
                <SelectValue placeholder="Target type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="role">Role</SelectItem>
                <SelectItem value="class">Class</SelectItem>
                <SelectItem value="school">School</SelectItem>
              </SelectContent>
            </Select>

            {targetType && (
              <Select value={targetId} onValueChange={setTargetId}>
                <SelectTrigger className="flex-1" data-testid="select-target-id">
                  <SelectValue placeholder="Select target" />
                </SelectTrigger>
                <SelectContent>
                  {(targetOptions[targetType as keyof typeof targetOptions] || []).map(option => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            <Button 
              onClick={addTarget}
              disabled={!targetType || !targetId}
              variant="outline"
              data-testid="button-add-target"
            >
              Add
            </Button>
          </div>

          {/* Selected Targets */}
          {targets.length > 0 && (
            <div className="space-y-2">
              <Label>Selected Recipients:</Label>
              <div className="flex flex-wrap gap-2">
                {targets.map((target, index) => (
                  <Badge key={index} variant="secondary" className="flex items-center gap-1">
                    {getTargetIcon(target.type)}
                    {target.label}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 ml-1"
                      onClick={() => removeTarget(index)}
                      data-testid={`button-remove-target-${index}`}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Send Button */}
        <Button
          onClick={sendMessage}
          disabled={isLoading || !message.trim() || targets.length === 0}
          className="w-full"
          data-testid="button-send-message"
        >
          {isLoading ? "Sending..." : "Send Notification"}
        </Button>
      </CardContent>
    </Card>
  );
}