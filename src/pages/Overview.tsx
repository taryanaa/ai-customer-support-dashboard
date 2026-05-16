import { useEffect, useState } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { Users, MessageSquare, Ticket, FileText, CheckCircle2, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

const COLORS = ['#2563EB', '#06B6D4', '#F59E0B', '#EF4444'];

export default function Overview() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/analytics/overview");
        const data = await res.json();
        setStats(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const chartData = [
    { name: "Mon", chats: 40, tickets: 24, resolution: 82 },
    { name: "Tue", chats: 30, tickets: 13, resolution: 85 },
    { name: "Wed", chats: 20, tickets: 98, resolution: 88 },
    { name: "Thu", chats: 27, tickets: 39, resolution: 84 },
    { name: "Fri", chats: 18, tickets: 48, resolution: 91 },
    { name: "Sat", chats: 23, tickets: 38, resolution: 89 },
    { name: "Sun", chats: 34, tickets: 43, resolution: 92 },
  ];

  const pieData = [
    { name: "Open", value: stats?.openTickets || 5 },
    { name: "Resolved", value: stats?.resolvedTickets || 12 },
    { name: "In Progress", value: 3 },
  ];

  if (loading) return <div className="p-8 text-slate-500 font-medium">Loading statistics...</div>;

  const StatItem = ({ title, value, badge, trend, progress, color }: any) => (
    <Card className="border-slate-200 shadow-sm rounded-xl">
      <CardContent className="p-5">
        <div className="flex justify-between items-start mb-2">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{title}</span>
          {trend ? (
            <span className={cn("text-[10px] font-bold uppercase", trend > 0 ? "text-emerald-500" : "text-red-500")}>
              {trend > 0 ? `+${trend}%` : `${trend}%`}
            </span>
          ) : badge && (
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">{badge}</span>
          )}
        </div>
        <div className="text-2xl font-bold text-slate-900">{value}</div>
        {progress !== undefined && (
          <div className="mt-3 w-full bg-slate-100 h-1 rounded-full overflow-hidden">
            <div className={cn("h-full transition-all duration-500", color || "bg-blue-600")} style={{ width: `${progress}%` }}></div>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatItem title="Total Chat Sessions" value="2,842" trend={12} progress={75} />
        <StatItem title="AI Resolution Rate" value="84.2%" badge="Target 90%" progress={84.2} color="bg-emerald-500" />
        <StatItem title="Open Tickets" value={stats?.openTickets || 0} badge="Urgent" color="text-red-600" />
        <StatItem title="Knowledge Units" value={`${stats?.totalKnowledgeBase || 0} Sources`} badge="Sync OK" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-slate-200 shadow-sm rounded-xl flex flex-col">
          <CardHeader className="p-5 border-b border-slate-100 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-sm font-bold text-slate-800">Support Demand vs AI Resolution</CardTitle>
            <div className="flex gap-2">
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-1 rounded cursor-pointer">Weekly</span>
              <span className="text-[10px] font-bold text-slate-400 px-2 py-1 hover:text-slate-600 cursor-pointer transition-colors">Monthly</span>
            </div>
          </CardHeader>
          <CardContent className="h-80 p-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8' }} />
                <YAxis fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8' }} />
                <Tooltip 
                  cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '11px' }}
                />
                <Bar dataKey="chats" fill="#2563EB" radius={[2, 2, 0, 0]} barSize={24} />
                <Bar dataKey="resolution" fill="#06B6D4" radius={[2, 2, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm rounded-xl">
          <CardHeader className="p-5 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800">Inquiry Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-80 flex flex-col p-6">
            <div className="flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3 pt-4 border-t border-slate-50">
              {pieData.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="text-[11px] font-bold text-slate-700 uppercase">{item.name}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-bold">{item.value} cases</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm rounded-xl">
        <CardHeader className="p-5 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-800">Resolution Performance Index</CardTitle>
        </CardHeader>
        <CardContent className="h-64 p-6">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="name" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8' }} />
              <YAxis fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8' }} />
              <Tooltip />
              <Line type="monotone" dataKey="resolution" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4, fill: '#2563EB', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
