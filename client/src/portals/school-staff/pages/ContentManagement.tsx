import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import ContentLibrary from "../components/ContentLibrary";
import ContentCreateModal from "../components/ContentCreateModal";
import type { ActivityFeed } from "@shared/schema";

export default function ContentManagement() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingContent, setEditingContent] = useState<ActivityFeed | null>(null);

  const handleEditContent = (content: ActivityFeed) => {
    setEditingContent(content);
    setShowCreateModal(true);
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
    setEditingContent(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Content Management</h1>
          <p className="text-gray-600 mt-1">
            Create and manage news, reminders, photos, and events for parents
          </p>
        </div>
        
        <Button 
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Content
        </Button>
      </div>

      <ContentLibrary onEditContent={handleEditContent} />

      <ContentCreateModal
        isOpen={showCreateModal}
        onClose={handleCloseModal}
        // If editing, we could pass the content data here
        // editData={editingContent}
      />
    </div>
  );
}