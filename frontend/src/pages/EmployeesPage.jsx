import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Eye, Pencil, Power, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/ui/StatusBadge';
import Pagination from '../components/ui/Pagination';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import EmptyState from '../components/ui/EmptyState';
import SearchFilterBar from '../components/ui/SearchFilterBar';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { formatDate, getInitials } from '../utils/formatters';

export default function EmployeesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const isAdmin = user?.role === 'HR_ADMIN';

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      api
        .get('/departments')
        .then((res) => setDepartments(res.data.data || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/employees', {
        params: {
          search: search || undefined,
          departmentId: departmentId || undefined,
          status: statusFilter || undefined,
          page,
          limit: 10,
        },
      });
      setEmployees(res.data.data || []);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, statusFilter, page]);

  useEffect(() => {
    const t = setTimeout(loadEmployees, 200);
    return () => clearTimeout(t);
  }, [loadEmployees]);

  const handleToggleStatus = async () => {
    if (!toggleTarget) return;
    setUpdating(true);
    try {
      await api.patch(`/employees/${toggleTarget.id}/status`, {
        isActive: !toggleTarget.isActive,
      });
      toast.success(
        `${toggleTarget.fullName} has been ${toggleTarget.isActive ? 'deactivated' : 'activated'}.`
      );
      setToggleTarget(null);
      loadEmployees();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SearchFilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search name, email, or employee ID..."
        >
          {isAdmin && (
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              className="input-field w-48"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          )}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-36"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </SearchFilterBar>

        {isAdmin && (
          <Link to="/employees/new" className="btn-primary shrink-0">
            <UserPlus className="w-4 h-4" /> Add Employee
          </Link>
        )}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading employees..." />
        ) : employees.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees found"
            description="No team members matched your current search criteria."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <th className="px-6 py-3.5">Employee</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(emp.fullName)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{emp.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {emp.employeeCode} · {emp.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-slate-800">{emp.department?.name}</p>
                        <p className="text-[11px] text-slate-500">{emp.designation}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={emp.role} showDot={false} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(emp.joiningDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={emp.isActive ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => navigate(`/employees/${emp.id}`)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                            title="View profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                onClick={() => navigate(`/employees/${emp.id}/edit`)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50"
                                title="Edit employee"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {emp.id !== user.id && (
                                <button
                                  onClick={() => setToggleTarget(emp)}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    emp.isActive
                                      ? 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                                      : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                  }`}
                                  title={emp.isActive ? 'Deactivate' : 'Activate'}
                                >
                                  <Power className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleToggleStatus}
        loading={updating}
        variant={toggleTarget?.isActive ? 'danger' : 'success'}
        title={toggleTarget?.isActive ? 'Deactivate Account' : 'Activate Account'}
        message={
          toggleTarget?.isActive
            ? `Deactivating ${toggleTarget?.fullName} will immediately prevent them from signing in. Historical leave records will be preserved.`
            : `Re-activate account access for ${toggleTarget?.fullName}?`
        }
        confirmLabel={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
}
