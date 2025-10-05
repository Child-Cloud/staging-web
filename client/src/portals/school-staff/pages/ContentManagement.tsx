import { parseJsonSafe } from "@/lib/http";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import ContentLibrary from "../components/ContentLibrary";

export default function ContentManagement() {
  const [, setLocation] = useLocation();

  const handleEditContent = (content: any) => {
    setLocation(`/content/edit/${content.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Broadcast</h1>
          <p className="text-gray-600 mt-1">
            Broadcast news, reminders, photos, and events
          </p>
        </div>
        
        <Button 
          onClick={() => setLocation('/content/new')}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Content
        </Button>
      </div>

      <ContentLibrary />

    </div>
  );
}