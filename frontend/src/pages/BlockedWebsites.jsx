import React, { useState, useEffect } from 'react';
import { ShieldBan, Trash2, Plus, Globe, AlertCircle } from 'lucide-react';
import api from '../api/axios';

const BlockedWebsites = () => {
    const [websites, setWebsites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newDomain, setNewDomain] = useState('');
    const [adding, setAdding] = useState(false);

    const fetchWebsites = async () => {
        try {
            const { data } = await api.get('/blocked-websites');
            setWebsites(data);
        } catch (error) {
            console.error('Error fetching blocked websites:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchWebsites(); }, []);

    const handleAddDomain = async (e) => {
        e.preventDefault();
        if (!newDomain) return;
        setAdding(true);
        try {
            await api.post('/blocked-websites', { domain: newDomain });
            setNewDomain('');
            fetchWebsites();
        } catch (error) {
            alert(error.response?.data?.message || 'Error adding website');
        } finally {
            setAdding(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Unblock this website?')) {
            try {
                await api.delete(`/blocked-websites/${id}`);
                fetchWebsites();
            } catch (error) {
                alert('Error removing website');
            }
        }
    };

    if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-3 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div></div>;

    return (
        <div className="max-w-4xl">
            <div className="mb-6">
                <h2 className="text-2xl font-bold dark:text-white flex items-center gap-2">
                    <ShieldBan size={24} className="text-red-500" />
                    Blocked Websites
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Domains blocked for Normal users. Pro and Admin users bypass these restrictions.</p>
            </div>

            {/* Add domain form */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm mb-6">
                <form onSubmit={handleAddDomain} className="flex gap-3">
                    <div className="flex-1 relative">
                        <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none dark:text-white"
                            placeholder="e.g. facebook.com, instagram.com, youtube.com"
                            value={newDomain}
                            onChange={(e) => setNewDomain(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" disabled={adding} className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl text-sm flex items-center gap-2 shadow-sm shadow-red-600/20 disabled:opacity-70 whitespace-nowrap">
                        <Plus size={16} /> {adding ? 'Adding...' : 'Block Domain'}
                    </button>
                </form>
            </div>

            {/* Info card */}
            <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30 rounded-xl p-4 mb-6 flex items-start gap-3">
                <AlertCircle size={18} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                    <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">How blocking works</p>
                    <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">Blocked domains apply only to <strong>Normal</strong> users. Admin and Pro users always have full access. Changes take effect immediately — the proxy fetches the live blocklist automatically.</p>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="px-6 py-3.5 font-semibold">Domain</th>
                            <th className="px-6 py-3.5 font-semibold">Added By</th>
                            <th className="px-6 py-3.5 font-semibold">Date</th>
                            <th className="px-6 py-3.5 font-semibold text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {websites.length > 0 ? (
                            websites.map((site) => (
                                <tr key={site._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/20 flex items-center justify-center flex-shrink-0">
                                                <ShieldBan size={14} className="text-red-500" />
                                            </div>
                                            <span className="font-semibold text-sm text-slate-800 dark:text-white">{site.domain}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">{site.addedBy?.username || 'System'}</td>
                                    <td className="px-6 py-4 text-sm text-slate-500 dark:text-slate-400">{new Date(site.createdAt).toLocaleDateString()}</td>
                                    <td className="px-6 py-4 text-right">
                                        <button onClick={() => handleDelete(site._id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg inline-flex" title="Unblock"><Trash2 size={16} /></button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="4" className="px-6 py-12 text-center text-slate-400 dark:text-slate-500">
                                    <Globe className="mx-auto mb-3 text-slate-300 dark:text-slate-600" size={32} />
                                    <p className="font-medium">No websites are blocked</p>
                                    <p className="text-xs mt-1">Use the form above to add domains to the block list.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default BlockedWebsites;
