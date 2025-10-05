import { parseJsonSafe } from "@/lib/http";
import { Messenger } from "@/components/messenger/Messenger";

export default function StudentMessages() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
      </div>
      
      <div className="bg-white rounded-lg shadow">
        <Messenger />
      </div>
    </div>
  );
}