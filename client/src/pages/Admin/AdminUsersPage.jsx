import { useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { EmptyState, ErrorMessage, Loading } from "../../components/common/Feedback";

const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState("");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isCurrentRequest = true;

    async function loadUsers() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/admin/users", {
          params: { page, limit: 10 },
        });
        const result = unwrapData(response);

        if (isCurrentRequest) {
          setUsers(Array.isArray(result.items) ? result.items : []);
          setPages(result.pagination?.pages || 1);
        }
      } catch (requestError) {
        if (isCurrentRequest) {
          setError(requestError.message);
        }
      } finally {
        if (isCurrentRequest) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    // Keep an older page request from replacing the page the admin is viewing now.
    return () => {
      isCurrentRequest = false;
    };
  }, [page, refreshKey]);

  async function updateUserStatus(account) {
    const isActive = !account.isActive;
    const isCurrentUser =
      String(currentUser?._id || currentUser?.id) === String(account._id);

    if (isCurrentUser && !isActive) {
      setError("You cannot suspend your own account.");
      return;
    }

    if (
      !isActive &&
      !window.confirm(
        `Suspend ${account.name}'s account? They will not be able to sign in until it is reactivated.`
      )
    ) {
      return;
    }

    setBusyUserId(account._id);
    setError("");

    try {
      await api.patch(`/admin/users/${account._id}/status`, { isActive });
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyUserId("");
    }
  }

  return (
    <section aria-labelledby="admin-users-title">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1 id="admin-users-title">User accounts</h1>
          <p>Review account status and restore access when needed.</p>
        </div>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {error && (
        <button
          className="button button-primary"
          type="button"
          onClick={() => setRefreshKey((key) => key + 1)}
        >
          Refresh accounts
        </button>
      )}

      {loading ? (
        <Loading />
      ) : users.length ? (
        <>
          <div className="card-grid">
            {users.map((account) => {
              const isCurrentUser =
                String(currentUser?._id || currentUser?.id) ===
                String(account._id);

              return (
                <article className="resource-card" key={account._id}>
                  <div className="card-meta">
                    <span>
                      {account.globalRole === "admin"
                        ? "Administrator"
                        : "Member"}
                    </span>
                    <span>{account.isActive ? "Active" : "Suspended"}</span>
                  </div>
                  <h2>{account.name}</h2>
                  <p>{account.email}</p>
                  {isCurrentUser && (
                    <p className="card-foot">This is your account.</p>
                  )}
                  <button
                    className={
                      account.isActive
                        ? "button button-dark"
                        : "button button-primary"
                    }
                    type="button"
                    disabled={
                      busyUserId === account._id ||
                      (isCurrentUser && account.isActive)
                    }
                    onClick={() => updateUserStatus(account)}
                  >
                    {busyUserId === account._id
                      ? "Saving…"
                      : account.isActive
                        ? "Suspend account"
                        : "Reactivate account"}
                  </button>
                </article>
              );
            })}
          </div>
          <div className="pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((currentPage) => currentPage - 1)}
            >
              Previous
            </button>
            <span>
              Page {page} of {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage((currentPage) => currentPage + 1)}
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <EmptyState
          title="No user accounts found"
          text="There are no accounts to show on this page."
        />
      )}
    </section>
  );
}
