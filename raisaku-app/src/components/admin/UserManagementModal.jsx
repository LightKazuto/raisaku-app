import { useState, useEffect } from "react";
import axios from "axios";
import Icon from "../ui/Icon";
import Button from "../ui/Button";
import { API_URL } from "../../config/api";

// Semua endpoint user wajib login: kirim token admin di header Authorization
const authConfig = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("admin_token")}` },
});

const emptyForm = { username: "", email: "", password: "" };

export default function UserManagementModal({ onClose, currentUser }) {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const errorText = (error, fallback) =>
    error.response?.data?.message || fallback;

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const response = await axios.get(`${API_URL}/users`, authConfig());
      if (response.data.success) setUsers(response.data.data);
    } catch (error) {
      console.error("Gagal memuat user:", error);
      setMessage({
        type: "error",
        text: errorText(error, "Gagal mengambil daftar user dari server."),
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const resetForm = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setShowPassword(false);
  };

  const handleStartEdit = (user) => {
    setEditingUser(user);
    setForm({ username: user.username, email: user.email, password: "" });
    setMessage({ type: "", text: "" });
  };

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    const username = form.username.trim();
    const email = form.email.trim();

    if (!username || !email) {
      setMessage({ type: "error", text: "Username dan email wajib diisi." });
      return;
    }
    if (!editingUser && form.password.length < 6) {
      setMessage({
        type: "error",
        text: "Password minimal 6 karakter.",
      });
      return;
    }
    if (editingUser && form.password && form.password.length < 6) {
      setMessage({
        type: "error",
        text: "Password baru minimal 6 karakter.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingUser) {
        const payload = { username, email };
        if (form.password) payload.password = form.password;
        await axios.put(
          `${API_URL}/users/${editingUser.id}`,
          payload,
          authConfig(),
        );
        setMessage({
          type: "success",
          text: `User "${username}" berhasil diperbarui!`,
        });
      } else {
        await axios.post(
          `${API_URL}/users/register`,
          { username, email, password: form.password },
          authConfig(),
        );
        setMessage({
          type: "success",
          text: `User "${username}" berhasil ditambahkan!`,
        });
      }
      resetForm();
      fetchUsers();
    } catch (error) {
      console.error("Gagal menyimpan user:", error);
      setMessage({
        type: "error",
        text: errorText(error, "Gagal menyimpan user. Silakan coba lagi."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`Hapus user "${user.username}" secara permanen?`)) {
      return;
    }

    setDeletingId(user.id);
    setMessage({ type: "", text: "" });
    try {
      const response = await axios.delete(
        `${API_URL}/users/${user.id}`,
        authConfig(),
      );
      setMessage({
        type: "success",
        text: response.data.message || `User "${user.username}" dihapus.`,
      });
      if (editingUser?.id === user.id) resetForm();
      fetchUsers();
    } catch (error) {
      console.error("Gagal menghapus user:", error);
      setMessage({
        type: "error",
        text: errorText(error, "Gagal menghapus user."),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const isSelf = (user) =>
    currentUser && String(currentUser.id) === String(user.id);

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-ink/50 p-0 backdrop-blur-sm sm:place-items-center sm:p-5">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-8 sm:py-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-brand/20 bg-brand-soft text-brand">
              <Icon name="users" className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold text-ink">Kelola User</h2>
              <p className="text-xs text-muted">
                Lihat, tambah, ubah, dan hapus akun admin
              </p>
            </div>
          </div>
          <Button className="size-9 shrink-0" onClick={onClose} variant="ghost">
            <Icon name="close" className="size-4" />
          </Button>
        </div>

        <div className="space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-6 sm:p-8">
          {message.text && (
            <div
              className={`rounded-xl border p-3.5 text-xs font-bold ${
                message.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-600"
              }`}
            >
              {message.text}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-line bg-gray-50/70 p-4 sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted">
                {editingUser
                  ? `Edit User: ${editingUser.username}`
                  : "Tambah User Baru"}
              </h3>
              {editingUser && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-bold text-gray-500 underline hover:text-ink"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-gray-700">
                  Username <span className="text-red-500">*</span>
                </span>
                <input
                  className="field"
                  value={form.username}
                  onChange={handleChange("username")}
                  placeholder="min. 3 karakter"
                  autoComplete="off"
                  required
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-gray-700">
                  Email <span className="text-red-500">*</span>
                </span>
                <input
                  className="field"
                  type="email"
                  value={form.email}
                  onChange={handleChange("email")}
                  placeholder="nama@email.com"
                  autoComplete="off"
                  required
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-bold text-gray-700">
                  {editingUser ? "Password Baru (opsional)" : "Password"}{" "}
                  {!editingUser && <span className="text-red-500">*</span>}
                </span>
                <div className="relative">
                  <input
                    className="field pr-16"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={handleChange("password")}
                    placeholder={
                      editingUser
                        ? "Kosongkan jika tidak diganti"
                        : "min. 6 karakter"
                    }
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted hover:text-brand"
                  >
                    {showPassword ? "Sembunyi" : "Lihat"}
                  </button>
                </div>
              </label>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end">
              {editingUser && (
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 w-full px-4 text-xs font-bold sm:h-9 sm:w-auto"
                  onClick={resetForm}
                  disabled={isSubmitting}
                >
                  Batal
                </Button>
              )}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-10 w-full px-5 text-xs font-bold sm:h-9 sm:w-auto"
              >
                {isSubmitting
                  ? "Menyimpan..."
                  : editingUser
                    ? "Simpan Perubahan"
                    : "+ Tambah User"}
              </Button>
            </div>
          </form>

          <div>
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-muted">
              Daftar User ({users.length})
            </h3>

            {isLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-2xl bg-gray-100"
                  />
                ))}
              </div>
            ) : users.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line p-8 text-center text-xs text-muted">
                Belum ada user.
              </div>
            ) : (
              <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {users.map((user) => {
                  const self = isSelf(user);
                  const isEditing = editingUser?.id === user.id;
                  return (
                    <div
                      key={user.id}
                      className={`flex flex-col justify-between gap-3 p-3.5 transition sm:flex-row sm:items-center sm:p-4 ${
                        isEditing ? "bg-brand-soft/40" : "hover:bg-gray-50/60"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <strong className="text-sm font-extrabold text-ink">
                            {user.username}
                          </strong>
                          {self && (
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                              Anda
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {user.email}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:self-center">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(user)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-ink shadow-sm transition hover:border-brand hover:text-brand"
                        >
                          <Icon name="edit" className="size-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(user)}
                          disabled={self || deletingId === user.id}
                          title={
                            self
                              ? "Akun yang sedang dipakai tidak dapat dihapus"
                              : "Hapus user"
                          }
                          className={`inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-xs font-bold shadow-sm transition ${
                            self
                              ? "cursor-not-allowed border-line bg-gray-50 text-gray-300"
                              : "border-line bg-white text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                          }`}
                        >
                          <Icon name="trash" className="size-3.5" />
                          <span>{deletingId === user.id ? "..." : "Hapus"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-line bg-gray-50 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-4">
          <Button
            type="button"
            variant="secondary"
            className="h-10 w-full px-5 text-xs font-bold sm:w-auto"
            onClick={onClose}
          >
            Tutup
          </Button>
        </div>
      </div>
    </div>
  );
}
