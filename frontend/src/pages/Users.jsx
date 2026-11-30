import { useCallback, useEffect, useState } from "react";
import {
  Plus, RefreshCw, Search, Pencil, ShieldCheck, ShieldOff,
  KeyRound, Users as UsersIcon, X, UserCheck, UserX
} from "lucide-react";
import { userApi } from "../services/api";
import { useAuth } from "../context/useAuth";

const ROLES = [
  "ADMIN",
  "INVENTORY_MANAGER",
  "PROCUREMENT_OFFICER",
  "SALES_OFFICER",
];

const emptyForm = {
  name: "",
  email: "",
  password: "",
  role: "INVENTORY_MANAGER",
};

function normalizeUsers(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.users)) return response.users;
  return [];
}

function roleLabel(role) {
  return String(role || "").replaceAll("_", " ");
}

export default function Users() {
  const { user } = useAuth();
  const currentUserId = user?.id ?? user?.userId;
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [modal, setModal] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await userApi.getAll();
      setUsers(normalizeUsers(response));
    } catch (err) {
      setError(err.message || "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadUsers();
  }, [loadUsers]);

  const showMessage = (message) => {
    setSuccess(message);
    setError("");
    window.setTimeout(() => setSuccess(""), 3500);
  };

  const openCreate = () => {
    setSelectedUser(null);
    setForm(emptyForm);
    setError("");
    setModal("form");
  };

  const openEdit = (item) => {
    setSelectedUser(item);
    setForm({
      name: item.name || "",
      email: item.email || "",
      password: "",
      role: item.role || "INVENTORY_MANAGER",
    });
    setError("");
    setModal("form");
  };

  const saveUser = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.name.trim() || !form.email.trim()) {
      setError("Name and email are required.");
      return;
    }

    if (!selectedUser && form.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setSaving(true);
    try {
      if (selectedUser) {
        await userApi.update(selectedUser.id, {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
        });
        setModal("");
        showMessage("User details updated successfully.");
      } else {
        await userApi.create({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        });
        setModal("");
        showMessage("User created successfully.");
      }
      await loadUsers();
    } catch (err) {
      setError(err.message || "Unable to save user.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (item) => {
    if (String(item.id) === String(currentUserId) && item.active) {
      setError("You cannot deactivate your own account.");
      return;
    }

    const action = item.active ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${action} ${item.name}'s account?`)) {
      return;
    }

    setError("");
    try {
      await userApi.updateStatus(item.id, !item.active);
      showMessage(`Account ${action}d successfully.`);
      await loadUsers();
    } catch (err) {
      setError(err.message || "Unable to update account status.");
    }
  };

  const openPassword = (item) => {
    setSelectedUser(item);
    setNewPassword("");
    setError("");
    setModal("password");
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await userApi.updatePassword(selectedUser.id, newPassword);
      setModal("");
      setNewPassword("");
      showMessage("User password updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to reset password.");
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = users.filter((item) => {
    const query = search.toLowerCase();
    const matchesSearch =
      String(item.name || "").toLowerCase().includes(query) ||
      String(item.email || "").toLowerCase().includes(query) ||
      String(item.role || "").toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ACTIVE" && item.active) ||
      (statusFilter === "INACTIVE" && !item.active);

    const matchesRole = roleFilter === "ALL" || item.role === roleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  const activeCount = users.filter((item) => item.active).length;
  const inactiveCount = users.length - activeCount;
  const adminCount = users.filter((item) => item.role === "ADMIN").length;

  return (
    <div className="users-page">
      <div className="users-page-header">
        <div>
          <h1>User Management</h1>
          <p>Manage system users, access roles and account security.</p>
        </div>
        <div className="users-header-actions">
          <button className="users-refresh-button" onClick={loadUsers} disabled={loading}>
            <RefreshCw size={16} className={loading ? "users-spin" : ""} />
            Refresh
          </button>
          <button className="users-primary-button" onClick={openCreate}>
            <Plus size={17} /> Add User
          </button>
        </div>
      </div>

      {error && <div className="users-alert error">{error}</div>}
      {success && <div className="users-alert success">{success}</div>}

      <div className="users-stats-grid">
        <div className="users-stat-card">
          <div className="users-stat-icon purple"><UsersIcon size={21} /></div>
          <div><span>Total Users</span><strong>{users.length}</strong></div>
        </div>
        <div className="users-stat-card">
          <div className="users-stat-icon green"><UserCheck size={21} /></div>
          <div><span>Active Accounts</span><strong>{activeCount}</strong></div>
        </div>
        <div className="users-stat-card">
          <div className="users-stat-icon orange"><UserX size={21} /></div>
          <div><span>Inactive Accounts</span><strong>{inactiveCount}</strong></div>
        </div>
        <div className="users-stat-card">
          <div className="users-stat-icon blue"><ShieldCheck size={21} /></div>
          <div><span>Administrators</span><strong>{adminCount}</strong></div>
        </div>
      </div>

      <section className="users-panel">
        <div className="users-toolbar">
          <div className="users-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, email or role..."
            />
          </div>
          <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
            <option value="ALL">All Roles</option>
            {ROLES.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <div className="users-table-wrapper">
          <table className="users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Account Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" className="users-empty">Loading users...</td></tr>
              ) : filteredUsers.length === 0 ? (
                <tr><td colSpan="5" className="users-empty">No matching users found.</td></tr>
              ) : filteredUsers.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="users-identity">
                      <div className="users-avatar">
                        {(item.name || "U").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <strong>{item.name}</strong>
                        <span>{item.email}</span>
                        {String(item.id) === String(currentUserId) &&
                          <small className="users-you-label">Your account</small>}
                      </div>
                    </div>
                  </td>
                  <td><span className="users-role">{roleLabel(item.role)}</span></td>
                  <td>
                    <span className={`users-status ${item.active ? "active" : "inactive"}`}>
                      {item.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "—"}</td>
                  <td>
                    <div className="users-actions">
                      <button title="Edit user" onClick={() => openEdit(item)}>
                        <Pencil size={15} />
                      </button>
                      <button title="Reset password" onClick={() => openPassword(item)}>
                        <KeyRound size={15} />
                      </button>
                      <button
                        title={item.active ? "Deactivate account" : "Activate account"}
                        className={item.active ? "danger" : "activate"}
                        onClick={() => toggleStatus(item)}
                      >
                        {item.active ? <ShieldOff size={15} /> : <ShieldCheck size={15} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="users-table-footer">
          Showing {filteredUsers.length} of {users.length} users
        </div>
      </section>

      {modal === "form" && (
        <div className="users-modal-backdrop" onClick={() => !saving && setModal("")}>
          <div className="users-modal" onClick={(event) => event.stopPropagation()}>
            <div className="users-modal-header">
              <div>
                <h2>{selectedUser ? "Edit User" : "Create User"}</h2>
                <p>{selectedUser ? "Update user details and access role." : "Add a new StockWise system user."}</p>
              </div>
              <button className="users-close-button" onClick={() => setModal("")}><X size={19} /></button>
            </div>
            <form onSubmit={saveUser}>
              <label>Full Name</label>
              <input required minLength="2" maxLength="100" value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Enter full name" />

              <label>Email Address</label>
              <input required type="email" maxLength="150" value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                placeholder="user@example.com" />

              {!selectedUser && <>
                <label>Password</label>
                <input required type="password" minLength="8" maxLength="100"
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder="Minimum 8 characters" />
              </>}

              <label>System Role</label>
              <select value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value })}>
                {ROLES.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
              </select>

              {error && <div className="users-modal-error">{error}</div>}
              <div className="users-modal-actions">
                <button type="button" className="users-cancel-button" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="users-primary-button" disabled={saving}>
                  {saving ? "Saving..." : selectedUser ? "Save Changes" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === "password" && (
        <div className="users-modal-backdrop" onClick={() => !saving && setModal("")}>
          <div className="users-modal users-password-modal" onClick={(event) => event.stopPropagation()}>
            <div className="users-modal-header">
              <div>
                <h2>Reset Password</h2>
                <p>Set a new password for {selectedUser?.name}.</p>
              </div>
              <button className="users-close-button" onClick={() => setModal("")}><X size={19} /></button>
            </div>
            <form onSubmit={resetPassword}>
              <label>New Password</label>
              <input type="password" required minLength="8" maxLength="100"
                value={newPassword} onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Enter new password" />
              <small className="users-password-hint">Password must contain at least 8 characters.</small>
              {error && <div className="users-modal-error">{error}</div>}
              <div className="users-modal-actions">
                <button type="button" className="users-cancel-button" onClick={() => setModal("")}>Cancel</button>
                <button type="submit" className="users-primary-button" disabled={saving}>
                  {saving ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
