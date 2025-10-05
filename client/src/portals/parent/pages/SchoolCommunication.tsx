import { parseJsonSafe } from "@/lib/http";
import { Messenger } from "@/components/messenger/Messenger";

export default function SchoolCommunication() {
  return (
    <div className="h-full">
      <Messenger />
    </div>
  );
}