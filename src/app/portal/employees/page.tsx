"use client";

import { useEffect, useState } from "react";

type Employee = {
  id: string;
  name: string;
  email: string;
  role: "owner" | "field_employee" | "store_employee";
  status: "active" | "suspended";
};

const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  field_employee: "Field Employee",
  store_employee: "Store Employee (POS)",
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("field_employee");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/portal/employees");
    const data = await res.json();
    setEmployees(data.employees ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await fetch("/api/portal/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(data.error ?? "Could not add employee.");
      return;
    }

    setName("");
    setEmail("");
    setPassword("");
    setRole("field_employee");
    setShowForm(false);
    load();
  }

  async function toggleStatus(employee: Employee) {
    const next = employee.status === "suspended" ? "active" : "suspended";
    await fetch(`/api/portal/employees/${employee.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <span className="eyebrow">Team</span>
          <h1 className="text-3xl font-display font-bold mt-3">🧑‍💼 Employees</h1>
          <p className="text-slate-muted text-sm mt-1">
            Field staff can add parties and orders. Store staff use the POS.
          </p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary">
          {showForm ? "Cancel" : "+ Add Employee"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="app-card p-6 mb-6 space-y-4">
          {error && <div className="pill pill-danger block w-full py-3 px-4 text-sm">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Employee name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="app-input w-full"
                placeholder="Ravi Kumar"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Employee type
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="app-input w-full"
              >
                <option value="field_employee">Field Employee</option>
                <option value="store_employee">Store Employee (POS)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Login email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="app-input w-full"
                placeholder="ravi@business.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-muted mb-2">
                Set a password (min 8 chars)
              </label>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="app-input w-full"
                placeholder="Share this with them directly"
              />
            </div>
          </div>
          <p className="text-xs text-slate-muted">
            There's no email invite yet — share this email/password with your employee
            yourself so they can sign in at the portal login page.
          </p>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Adding…" : "Add employee"}
          </button>
        </form>
      )}

      <div className="app-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-muted border-b border-black/[0.06]">
              <th className="px-6 py-4 font-semibold text-xs uppercase">Name</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Email</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Role</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase">Status</th>
              <th className="px-6 py-4 font-semibold text-xs uppercase text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-muted">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && employees.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-slate-muted">
                  No employees yet.
                </td>
              </tr>
            )}
            {employees.map((e) => (
              <tr key={e.id} className="border-b border-black/[0.04] last:border-0">
                <td className="px-6 py-4 font-semibold">{e.name}</td>
                <td className="px-6 py-4 text-slate-muted">{e.email}</td>
                <td className="px-6 py-4">
                  <span className="pill pill-neutral">{ROLE_LABEL[e.role]}</span>
                </td>
                <td className="px-6 py-4">
                  <span className={`pill ${e.status === "active" ? "pill-success" : "pill-danger"}`}>
                    {e.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  {e.role !== "owner" && (
                    <button
                      onClick={() => toggleStatus(e)}
                      className="text-xs font-semibold text-saffron-deep hover:underline"
                    >
                      {e.status === "suspended" ? "Reactivate" : "Suspend"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
