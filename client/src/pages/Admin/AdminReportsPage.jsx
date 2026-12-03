import { useEffect, useState } from "react";
import api from "../../services/api";
import { EmptyState, ErrorMessage, Loading } from "../../components/common/Feedback";

const REPORT_STATUSES = [
  { value: "all", label: "All reports" },
  { value: "open", label: "Open" },
  { value: "reviewing", label: "In review" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
];

const unwrapData = (response) =>
  response?.data?.data ?? response?.data ?? {};

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [status, setStatus] = useState("open");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyReportId, setBusyReportId] = useState("");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isCurrentRequest = true;

    async function loadReports() {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/admin/reports", {
          params: {
            page,
            limit: 10,
            ...(status !== "all" ? { status } : {}),
          },
        });
        const result = unwrapData(response);

        if (isCurrentRequest) {
          setReports(Array.isArray(result.items) ? result.items : []);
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

    loadReports();

    // A previous filter request should not replace results for the latest filter.
    return () => {
      isCurrentRequest = false;
    };
  }, [page, refreshKey, status]);

  async function updateReport(reportId, nextStatus) {
    const report = reports.find((item) => item._id === reportId);
    if (
      nextStatus === "resolved" &&
      ["community", "channel"].includes(report?.targetType) &&
      !window.confirm(
        `Resolve this report and suspend the reported ${report.targetType}? Members will not be able to access it until an administrator takes further action.`,
      )
    ) {
      return;
    }

    setBusyReportId(reportId);
    setError("");

    try {
      await api.patch(`/admin/reports/${reportId}`, {
        status: nextStatus,
        resolution: resolutionNotes[reportId] || "",
      });
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyReportId("");
    }
  }

  return (
    <section aria-labelledby="admin-reports-title">
      <div className="page-heading">
        <div>
          <p className="eyebrow">ADMINISTRATION</p>
          <h1 id="admin-reports-title">Report queue</h1>
          <p>Review reports and record what you decided to do.</p>
        </div>
      </div>

      <div className="panel">
        <p>
          Resolving a report about a post or comment hides it. Resolving a
          community or channel report suspends that item. An administrator can
          reactivate a community later. Reports about users do not suspend
          accounts; manage account status separately.
        </p>
      </div>

      <label className="field" htmlFor="report-status">
        Show reports
        <select
          id="report-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          {REPORT_STATUSES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <ErrorMessage>{error}</ErrorMessage>
      {error && (
        <button
          className="button button-primary"
          type="button"
          onClick={() => setRefreshKey((key) => key + 1)}
        >
          Refresh reports
        </button>
      )}

      {loading ? (
        <Loading />
      ) : reports.length ? (
        <>
          <div className="card-grid">
            {reports.map((report) => (
              <article className="resource-card" key={report._id}>
                <div className="card-meta">
                  <span>{report.targetType} report</span>
                  <span>{report.status}</span>
                </div>
                <h2>{report.reason}</h2>
                <p>{report.details || "The reporter did not add more details."}</p>
                <p>
                  Reported by {report.reporter?.name || "Unknown reporter"}
                  {report.reporter?.email ? ` (${report.reporter.email})` : ""}
                </p>
                <p>
                  Reported item:{" "}
                  {typeof report.targetId === "object"
                    ? report.targetId?._id
                    : report.targetId}
                </p>
                {report.status !== "resolved" &&
                  report.status !== "dismissed" && (
                    <>
                      <label className="field">
                        Resolution note
                        <textarea
                          rows="2"
                          value={resolutionNotes[report._id] || ""}
                          onChange={(event) =>
                            setResolutionNotes((notes) => ({
                              ...notes,
                              [report._id]: event.target.value,
                            }))
                          }
                        />
                      </label>
                      <div className="hero-actions">
                        {report.status !== "reviewing" && (
                          <button
                            className="button button-quiet"
                            type="button"
                            disabled={busyReportId === report._id}
                            onClick={() =>
                              updateReport(report._id, "reviewing")
                            }
                          >
                            Start review
                          </button>
                        )}
                        <button
                          className="button button-primary"
                          type="button"
                          disabled={
                            busyReportId === report._id ||
                            !resolutionNotes[report._id]?.trim()
                          }
                          onClick={() =>
                            updateReport(report._id, "resolved")
                          }
                        >
                          {["community", "channel"].includes(report.targetType)
                            ? `Resolve and suspend ${report.targetType}`
                            : "Resolve report"}
                        </button>
                        <button
                          className="button button-dark"
                          type="button"
                          disabled={busyReportId === report._id}
                          onClick={() =>
                            updateReport(report._id, "dismissed")
                          }
                        >
                          Dismiss
                        </button>
                      </div>
                    </>
                  )}
              </article>
            ))}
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
          title="No reports here"
          text="Choose another status to see more reports."
        />
      )}
    </section>
  );
}
