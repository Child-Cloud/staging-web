import ActivityFeed from "../components/ActivityFeed";
import SchoolTerms from "../components/SchoolTerms";

export default function ParentDashboard() {
  return (
    <div className="w-full max-w-none space-y-6">
      <SchoolTerms />
      <ActivityFeed />
    </div>
  );
}