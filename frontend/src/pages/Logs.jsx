import React, { useState, useEffect } from 'react';
import { Filter, Search, ScrollText, Globe, Download, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Logs = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    // Per-user filtering from URL query params
    const userIdParam = searchParams.get('userId');
    const usernameParam = searchParams.get('username');

    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [domainFilter, setDomainFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [mainOnly, setMainOnly] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            let queryUrl = `/logs?page=${page}&limit=100&`;
            if (domainFilter) queryUrl += `domain=${domainFilter}&`;
            if (statusFilter) queryUrl += `status=${statusFilter}&`;
            if (mainOnly) queryUrl += `mainOnly=true&`;
            if (userIdParam) queryUrl += `user=${userIdParam}&`;
            if (usernameParam && !userIdParam) queryUrl += `username=${usernameParam}&`;
            const { data } = await api.get(queryUrl);

            // Handle both old format (array) and new format (paginated object)
            if (Array.isArray(data)) {
                setLogs(data);
                setTotalPages(1);
                setTotal(data.length);
            } else {
                setLogs(data.logs || []);
                setTotalPages(data.totalPages || 1);
                setTotal(data.total || 0);
            }
        } catch (error) {
            console.error('Error fetching logs:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchLogs(); }, [statusFilter, page, mainOnly, userIdParam, usernameParam]);

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchLogs();
    };

    const exportCSV = () => {
        const headers = 'Timestamp,User,Domain,URL,IP,Method,Status\n';
        const rows = logs.map(log =>
            `"${new Date(log.createdAt).toLocaleString()}","${log.user?.username || log.username || 'Unknown'}","${log.domain}","${log.url || ''}","${log.ipAddress}","${log.method || ''}","${log.status}"`
        ).join('\n');
        const blob = new Blob([headers + rows], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wifi_logs_${usernameParam || 'all'}_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    return (
        <div className="flex flex-col h-[calc(100vh-140px)]">
            {/* User-specific banner */}
            {usernameParam && (
                <div className="mb-4 flex items-center gap-3 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
                    <button
                        onClick={() => navigate('/dashboard/logs')}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-700 dark:text-blue-300 bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-700 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
                    >
                        <ArrowLeft size={14} /> All Logs
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {usernameParam.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-semibold text-blue-800 dark:text-blue-200">
                            Viewing logs for <span className="text-blue-600 dark:text-blue-300">{usernameParam}</span>
                        </span>
                    </div>
                </div>
            )}

            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                        <ScrollText size={24} className="text-violet-500" />
                        Browsing Logs
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{total} total records</p>
                </div>
                <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl text-sm">
                    <Download size={16} /> Export CSV
                </button>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-slate-900 p-4 rounded-t-2xl border border-b-0 border-slate-100 dark:border-slate-800 flex flex-wrap gap-3 items-end">
                <form onSubmit={handleSearch} className="flex-1 min-w-[280px] flex gap-2">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input type="text" placeholder="Search by domain..." value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-white" />
                    </div>
                    <button type="submit" className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white font-medium rounded-xl text-sm">Search</button>
                </form>
                <div className="flex items-center gap-2 min-w-[180px]">
                    <Filter size={16} className="text-slate-400" />
                    <select className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 dark:text-white outline-none text-sm" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                        <option value="">All Statuses</option>
                        <option value="allowed">Allowed</option>
                        <option value="blocked">Blocked</option>
                    </select>
                </div>

                {/* Main Sites Only Toggle */}
                <button
                    onClick={() => { setMainOnly(!mainOnly); setPage(1); }}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all duration-200 ${mainOnly
                            ? 'bg-violet-50 dark:bg-violet-900/20 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                        }`}
                    title={mainOnly ? 'Showing main websites only — click to show all' : 'Showing all requests — click to filter'}
                >
                    {mainOnly ? <Eye size={16} /> : <EyeOff size={16} />}
                    {mainOnly ? 'Main Sites' : 'All Requests'}
                </button>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 flex-1 overflow-hidden flex flex-col shadow-sm">
                <div className="overflow-auto flex-1">
                    <table className="w-full text-left relative">
                        <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10">
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                <th className="px-6 py-3.5 font-semibold border-b dark:border-slate-800">Timestamp</th>
                                <th className="px-6 py-3.5 font-semibold border-b dark:border-slate-800">User</th>
                                <th className="px-6 py-3.5 font-semibold border-b dark:border-slate-800">Domain / URL</th>
                                <th className="px-6 py-3.5 font-semibold border-b dark:border-slate-800">Method</th>
                                <th className="px-6 py-3.5 font-semibold border-b dark:border-slate-800">IP Address</th>
                                <th className="px-6 py-3.5 font-semibold border-b dark:border-slate-800">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {loading ? (
                                <tr><td colSpan="6" className="px-6 py-12 text-center"><div className="w-6 h-6 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mx-auto"></div></td></tr>
                            ) : logs.length > 0 ? (
                                logs.map((log) => (
                                    <tr key={log._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors text-sm">
                                        <td className="px-6 py-3.5 text-slate-600 dark:text-slate-300">{new Date(log.createdAt).toLocaleString()}</td>
                                        <td className="px-6 py-3.5 font-medium dark:text-white">{log.user?.username || log.username || 'Unknown'}</td>
                                        <td className="px-6 py-3.5">
                                            <div className="font-medium text-slate-800 dark:text-slate-200">{log.domain}</div>
                                            {log.url && <div className="text-xs text-slate-400 truncate max-w-xs">{log.url}</div>}
                                        </td>
                                        <td className="px-6 py-3.5 text-slate-500 dark:text-slate-400 font-mono text-xs">{log.method || '-'}</td>
                                        <td className="px-6 py-3.5 text-slate-500 dark:text-slate-400 font-mono text-xs">{log.ipAddress}</td>
                                        <td className="px-6 py-3.5">
                                            <span className={`inline-flex px-2.5 py-1 text-xs font-bold rounded-full ${log.status === 'allowed'
                                                ? 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400'
                                                : 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400'
                                                }`}>{log.status?.toUpperCase()}</span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500">
                                        <Globe className="mx-auto mb-3 text-slate-300 dark:text-slate-600" size={32} />
                                        <p className="font-medium">No logs found</p>
                                        <p className="text-xs mt-1">
                                            {mainOnly
                                                ? 'No main website visits recorded. Try toggling "All Requests" to see background traffic.'
                                                : 'Logs appear when users browse through the proxy. Set browser proxy to this server\'s IP on port 3128.'}
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="bg-white dark:bg-slate-900 px-6 py-3 border border-t-0 border-slate-100 dark:border-slate-800 rounded-b-2xl flex items-center justify-between">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Page {page} of {totalPages}</p>
                    <div className="flex gap-2">
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage(p => p - 1)}
                            className="px-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                        >Previous</button>
                        <button
                            disabled={page >= totalPages}
                            onClick={() => setPage(p => p + 1)}
                            className="px-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                        >Next</button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Logs;
