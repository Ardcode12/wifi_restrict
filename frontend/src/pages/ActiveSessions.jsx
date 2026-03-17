import React, { useState, useEffect } from 'react';
import { Activity, Wifi, MonitorSmartphone, RefreshCw, UserX, Clock, ArrowDownUp } from 'lucide-react';
import api from '../api/axios';

const ActiveSessions = () => {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchSessions = async (showRefresh = false) => {
        if (showRefresh) setRefreshing(true);
        try {
            const { data } = await api.get('/sessions');
            setSessions(data);
        } catch (error) {
            console.error('Error fetching sessions:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchSessions();
        // Auto-refresh every 10 seconds
        const interval = setInterval(() => fetchSessions(), 10000);
        return () => clearInterval(interval);
    }, []);

    const handleDisconnect = async (sessionId) => {
        if (!window.confirm('Disconnect this user?')) return;
        try {
            await api.post(`/sessions/${sessionId}/disconnect`);
            fetchSessions();
        } catch (error) {
            alert('Error disconnecting user');
        }
    };

    const formatBytes = (bytes) => {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const timeAgo = (date) => {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        if (seconds < 60) return `${seconds}s ago`;
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        return `${Math.floor(hours / 24)}d ago`;
    };

    const roleBadge = (role) => {
        const styles = {
            admin: 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-400',
            pro: 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
            normal: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
        };
        return `inline-flex px-2 py-0.5 text-xs font-bold rounded-md ${styles[role] || styles.normal}`;
    };

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-3 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
        </div>
    );

    return (
        <div className="max-w-5xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                        <Activity size={24} className="text-green-500" />
                        Active Sessions
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        {sessions.length} device{sessions.length !== 1 ? 's' : ''} currently connected
                    </p>
                </div>
                <button
                    onClick={() => fetchSessions(true)}
                    disabled={refreshing}
                    className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white font-medium rounded-xl text-sm"
                >
                    <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                    Refresh
                </button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                            <Wifi size={18} className="text-green-600 dark:text-green-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold dark:text-white">{sessions.length}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Connected Now</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                            <ArrowDownUp size={18} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold dark:text-white">
                                {formatBytes(sessions.reduce((acc, s) => acc + (s.bytesUsed || 0), 0))}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Total Bandwidth</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-violet-100 dark:bg-violet-900/20 rounded-lg">
                            <Clock size={18} className="text-violet-600 dark:text-violet-400" />
                        </div>
                        <div>
                            <p className="text-2xl font-bold dark:text-white">
                                {sessions.reduce((acc, s) => acc + (s.requestCount || 0), 0)}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Total Requests</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sessions Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="px-6 py-3.5 font-semibold">User</th>
                            <th className="px-6 py-3.5 font-semibold">IP Address</th>
                            <th className="px-6 py-3.5 font-semibold">Last Site</th>
                            <th className="px-6 py-3.5 font-semibold">Bandwidth</th>
                            <th className="px-6 py-3.5 font-semibold">Requests</th>
                            <th className="px-6 py-3.5 font-semibold">Last Active</th>
                            <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {sessions.length > 0 ? (
                            sessions.map((session) => (
                                <tr key={session._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="relative">
                                                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white text-xs font-bold">
                                                    {session.user?.name?.charAt(0) || session.username?.charAt(0) || '?'}
                                                </div>
                                                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full"></div>
                                            </div>
                                            <div>
                                                <p className="font-semibold text-sm dark:text-white">{session.username}</p>
                                                <span className={roleBadge(session.user?.role)}>{session.user?.role?.toUpperCase()}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm font-mono text-slate-600 dark:text-slate-400">{session.ipAddress}</td>
                                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">{session.lastDomain || '-'}</td>
                                    <td className="px-6 py-4 text-sm font-semibold dark:text-white">{formatBytes(session.bytesUsed)}</td>
                                    <td className="px-6 py-4 text-sm dark:text-slate-300">{session.requestCount || 0}</td>
                                    <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">{timeAgo(session.lastActivity)}</td>
                                    <td className="px-6 py-4 text-right">
                                        <button
                                            onClick={() => handleDisconnect(session._id)}
                                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg inline-flex items-center gap-1 text-xs font-medium"
                                            title="Disconnect"
                                        >
                                            <UserX size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="7" className="px-6 py-16 text-center text-slate-400 dark:text-slate-500">
                                    <MonitorSmartphone className="mx-auto mb-3 text-slate-300 dark:text-slate-600" size={40} />
                                    <p className="font-semibold text-slate-600 dark:text-slate-300">No active sessions</p>
                                    <p className="text-xs mt-1 max-w-sm mx-auto">
                                        Sessions appear when users browse through the proxy.
                                        Make sure the proxy is running (<code>node proxy.js</code>) and the browser proxy is set to this server's IP on port 3128.
                                    </p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ActiveSessions;
