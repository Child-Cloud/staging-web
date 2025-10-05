import { parseJsonSafe } from "@/lib/http";
import { Messenger } from "@/components/messenger/Messenger";

export default function Messages() {
  return (
    <div className="h-[calc(100vh-4rem)]">
      <Messenger />
    </div>
  );
}