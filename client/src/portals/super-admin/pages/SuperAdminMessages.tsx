import { parseJsonSafe } from "@/lib/http";
import { Messenger } from "@/components/messenger/Messenger";

export default function SuperAdminMessages() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Platform Messages</h1>
        <p className="text-slate-300">Monitor and manage cross-platform communications</p>
      </div>
      
      <div className="bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 shadow-2xl">
        <Messenger />
      </div>
    </div>
  );
}