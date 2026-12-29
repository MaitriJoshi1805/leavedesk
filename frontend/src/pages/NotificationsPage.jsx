import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, CheckCircle2, XCircle, CalendarPlus, Wallet, Info } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import { getRelativeTime } from '../utils/formatters';

const TYPE_ICONS = {
  REQUEST_SUBMITTED: { icon: CalendarPlus, cls: 'bg-indigo-50 text-indigo-600' },
  REQUEST_APPROVED: { icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
  REQUEST_REJECTED: { icon: XCircle, cls: 'bg-rose-50 text-rose-600' },
  BALANCE_UPDATED: { icon: Wallet, cls: 'bg-sky-50 text-sky-600' },
  SYSTEM: { icon: Info, cls: 'bg-slate-100 text-slate-600' },
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { setUnreadNotifications } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications', {
        params: { unreadOnly: unreadOnly || undefined, limit: 50 },
      });
      setNotifications(res.data.data || []);
      setUnreadNotifications(res.data.unreadCount || 0);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/notifications/${notif.id}/read`);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        );
        setUnreadNotifications((c) => Math.max(0, c - 1));
      } catch (err) {
        toast.error(err.message);
      }
    }
    if (notif.entityType === 'LEAVE_REQUEST' && notif.entityId) {
      navigate(`/requests/${notif.entityId}`);
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setUnreadOnly(false)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border ${
              !unreadOnly
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setUnreadOnly(true)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border ${
              unreadOnly
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Unread Only
          </button>
        </div>

        <button onClick={handleMarkAll} className="btn-secondary">
          <CheckCheck className="w-4 h-4" /> Mark all read
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading notifications..." />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications"
            description="You're all caught up! Leave request updates will appear here."
          />
        ) : (
          <div className="divide-y divide-slate-100">
            {notifications.map((n) => {
              const meta = TYPE_ICONS[n.type] || TYPE_ICONS.SYSTEM;
              const Icon = meta.icon;
              return (
                <button
                  key={n.id}
                  onClick={() => handleMarkRead(n)}
                  className={`w-full text-left px-6 py-4 flex items-start gap-3.5 hover:bg-slate-50 transition-colors ${
                    !n.isRead ? 'bg-indigo-50/35' : ''
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.cls}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-sm ${!n.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                        {n.title}
                      </p>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                        {getRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-indigo-600 mt-2 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
