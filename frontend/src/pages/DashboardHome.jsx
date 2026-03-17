import React, { useState, useEffect } from 'react';
import { Users, Wifi, Globe, ShieldBan, ArrowUpRight, Activity, BarChart3 } from 'lucide-react';
import api from '../api/axios';

const StatCard = ({ title, value, icon: Icon, colorFrom, colorTo }) => (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all duration-300 group">
        <div className="flex items-start justify-between mb-4">
            <div className={`p-3 rounded-xl bg-gradient-to-br ${colorFrom} ${colorTo} shadow-lg`}>
                <Icon size={20} className="text-white" />
            </div>
        </div>
        <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white tabular-nums">{value}</h3>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">{title}</p>
    </div>
);

const DashboardHome = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get('/logs/stats');
                setStats(response.data);
            } catch (error) {
                console.error('Error fetching stats:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
        const interval = setInterval(fetchStats, 15000);
        return () => clearInterval(interval);
    }, []);

    const formatBytes = (bytes) => {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-3 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!stats) {
        return (
            <div className="bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 p-4 rounded-xl border border-red-200 dark:border-red-800">
                Failed to load statistics. Make sure the backend server is running.
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                <StatCard
                    title="Total Users"
                    value={stats.users?.total || 0}
                    icon={Users}
                    colorFrom="from-blue-500"
                    colorTo="to-blue-700"
                />
                <StatCard
                    title="Connected Now"
                    value={stats.activeSessions || 0}
                    icon={Activity}
                    colorFrom="from-emerald-500"
                    colorTo="to-emerald-700"
                />
                <StatCard
                    title="Blocked Sites"
                    value={stats.blockedWebsites || 0}
                    icon={ShieldBan}
                    colorFrom="from-red-500"
                    colorTo="to-red-700"
                />
                <StatCard
                    title="Today's Requests"
                    value={stats.today?.requests || 0}
                    icon={Globe}
                    colorFrom="from-violet-500"
                    colorTo="to-violet-700"
                />
                <StatCard
                    title="Today's Bandwidth"
                    value={formatBytes(stats.today?.bandwidth || 0)}
                    icon={BarChart3}
                    colorFrom="from-amber-500"
                    colorTo="to-amber-700"
                />
            </div>

            {/* Summary Cards Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">Normal Users</p>
                    <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{stats.users?.normal || 0}</p>
                    <div className="mt-3 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: stats.users?.total ? `${(stats.users.normal / stats.users.total) * 100}%` : '0%' }}></div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">Pro Users</p>
                    <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{stats.users?.pro || 0}</p>
                    <div className="mt-3 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-violet-500 rounded-full" style={{ width: stats.users?.total ? `${(stats.users.pro / stats.users.total) * 100}%` : '0%' }}></div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">Blocked Today</p>
                    <p className="text-2xl font-extrabold text-red-600 dark:text-red-400">{stats.today?.blocked || 0}</p>
                    <div className="mt-3 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-red-500 rounded-full" style={{ width: stats.today?.requests ? `${(stats.today.blocked / stats.today.requests) * 100}%` : '0%' }}></div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-1">Total All Time</p>
                    <p className="text-2xl font-extrabold text-slate-800 dark:text-white">{stats.logs?.total || 0}</p>
                    <p className="text-xs text-slate-400 mt-2">{stats.logs?.blocked || 0} blocked</p>
                </div>
            </div>

            {/* Top Domains Today */}
            {stats.topDomains && stats.topDomains.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Top Domains Today</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Most visited domains</p>
                    </div>
                    <div className="p-6">
                        <div className="space-y-3">
                            {stats.topDomains.map((d, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <span className="text-xs font-bold text-slate-400 w-6 text-right">{i + 1}</span>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-sm font-medium dark:text-white">{d._id}</span>
                                            <span className="text-xs text-slate-500 dark:text-slate-400">{d.count} requests • {formatBytes(d.bytes)}</span>
                                        </div>
                                        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-500 rounded-full"
                                                style={{ width: `${(d.count / stats.topDomains[0].count) * 100}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Recent Activity */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Recent Activity</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Latest browsing logs from proxy</p>
                    </div>
                    <a href="/dashboard/logs" className="text-blue-600 hover:text-blue-500 text-sm font-semibold flex items-center gap-1">
                        View All <ArrowUpRight size={14} />
                    </a>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                                <th className="px-6 py-3 font-semibold">Time</th>
                                <th className="px-6 py-3 font-semibold">User</th>
                                <th className="px-6 py-3 font-semibold">Domain</th>
                                <th className="px-6 py-3 font-semibold">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {stats.recentActivity?.length > 0 ? (
                                stats.recentActivity.map((log) => (
                                    <tr key={log._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                                            {new Date(log.createdAt).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm font-medium text-slate-700 dark:text-white">{log.user?.username || log.username || 'Unknown'}</span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300 font-mono">{log.domain}</td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2.5 py-1 text-xs font-bold rounded-full tracking-wide ${log.status === 'allowed'
                                                ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                                                : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                                                }`}>
                                                {log.status?.toUpperCase()}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500">
                                        <Globe className="mx-auto mb-3 text-slate-300 dark:text-slate-600" size={32} />
                                        <p className="font-medium">No activity logs yet</p>
                                        <p className="text-xs mt-1">Set your browser proxy to this server's IP on port 3128 and browse to see logs.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DashboardHome;
