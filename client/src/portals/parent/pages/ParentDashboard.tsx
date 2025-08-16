export default function ParentDashboard() {
  return (
    <div className="w-full max-w-none">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Parent Dashboard</h1>
          <p className="text-gray-600 mt-2">View your children's progress and school information</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-2">Children Overview</h3>
            <p className="text-gray-600">Quick view of all your children's information</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-2">Recent Attendance</h3>
            <p className="text-gray-600">Latest attendance records</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-lg font-semibold mb-2">Upcoming Events</h3>
            <p className="text-gray-600">School events and important dates</p>
          </div>
        </div>
      </div>
    </div>
  );
}