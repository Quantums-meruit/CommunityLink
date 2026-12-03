import { useState } from "react";

const SERIES = [
  { key: "users", label: "New members", color: "#5b62d6" },
  { key: "communities", label: "Communities", color: "#20836b" },
  { key: "posts", label: "Posts", color: "#db8844" },
];

const CHART_WIDTH = 720;
const CHART_HEIGHT = 250;
const LEFT = 46;
const RIGHT = 18;
const TOP = 20;
const BOTTOM = 42;
const PLOT_WIDTH = CHART_WIDTH - LEFT - RIGHT;
const PLOT_HEIGHT = CHART_HEIGHT - TOP - BOTTOM;

function formatDay(date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

export default function AdminActivityChart({ activity = [] }) {
  const [visibleSeries, setVisibleSeries] = useState({
    users: true,
    communities: true,
    posts: true,
  });

  const hasActivity = activity.some((day) =>
    SERIES.some(({ key }) => Number(day[key]) > 0)
  );
  const highestCount = Math.max(
    1,
    ...activity.flatMap((day) => SERIES.map(({ key }) => Number(day[key]) || 0))
  );
  const tickStep = Math.max(1, Math.ceil(highestCount / 4));
  const ticks = Array.from(
    { length: Math.floor(highestCount / tickStep) + 1 },
    (_, index) => index * tickStep
  );

  function pointFor(dayIndex, count) {
    const x =
      LEFT +
      (activity.length > 1
        ? (dayIndex / (activity.length - 1)) * PLOT_WIDTH
        : PLOT_WIDTH / 2);
    const y = TOP + PLOT_HEIGHT - (Number(count) / highestCount) * PLOT_HEIGHT;
    return { x, y };
  }

  function toggleSeries(key) {
    setVisibleSeries((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  return (
    <section className="admin-activity-panel" aria-labelledby="admin-activity-title">
      <div className="admin-activity-heading">
        <div>
          <p className="admin-dashboard-kicker">LAST 7 DAYS</p>
          <h2 id="admin-activity-title">Community activity</h2>
          <p>New accounts, communities, and posts created each day.</p>
        </div>
        {hasActivity && (
          <div className="admin-activity-totals">
            {SERIES.map(({ key, label, color }) => {
              const total = activity.reduce(
                (sum, day) => sum + (Number(day[key]) || 0),
                0
              );

              return (
                <span className="admin-activity-total" key={key}>
                  <span
                    className="admin-activity-dot"
                    style={{ "--series-color": color }}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                  <strong>{new Intl.NumberFormat().format(total)}</strong>
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="admin-activity-legend" aria-label="Toggle chart series">
        {SERIES.map(({ key, label, color }) => (
          <button
            className={`admin-activity-legend-button${visibleSeries[key] ? " is-active" : ""}`}
            key={key}
            type="button"
            aria-pressed={visibleSeries[key]}
            onClick={() => toggleSeries(key)}
          >
            <span
              className="admin-activity-dot"
              style={{ "--series-color": color }}
              aria-hidden="true"
            />
            {label}
          </button>
        ))}
      </div>

      {!hasActivity ? (
        <div className="admin-activity-empty">
          <span aria-hidden="true">7</span>
          <p>No new activity in the last seven days.</p>
          <span>New activity will appear here as your community grows.</span>
        </div>
      ) : (
        <>
          <div className="admin-activity-chart">
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              role="img"
              aria-labelledby="admin-activity-title admin-activity-description"
              preserveAspectRatio="none"
            >
              <desc id="admin-activity-description">
                Daily counts of new members, communities, and posts over the
                last seven days.
              </desc>
              {ticks.map((tick) => {
                const y = TOP + PLOT_HEIGHT - (tick / highestCount) * PLOT_HEIGHT;

                return (
                  <g key={tick}>
                    <line
                      className="admin-activity-gridline"
                      x1={LEFT}
                      x2={CHART_WIDTH - RIGHT}
                      y1={y}
                      y2={y}
                    />
                    <text
                      className="admin-activity-axis-label"
                      x={LEFT - 12}
                      y={y + 4}
                      textAnchor="end"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {activity.map((day, index) => {
                const x =
                  LEFT +
                  (activity.length > 1
                    ? (index / (activity.length - 1)) * PLOT_WIDTH
                    : PLOT_WIDTH / 2);

                return (
                  <text
                    className="admin-activity-axis-label"
                    key={day.date}
                    x={x}
                    y={CHART_HEIGHT - 12}
                    textAnchor="middle"
                  >
                    {formatDay(day.date)}
                  </text>
                );
              })}

              {SERIES.filter(({ key }) => visibleSeries[key]).map(
                ({ key, label, color }) => {
                  const points = activity.map((day, index) =>
                    pointFor(index, day[key])
                  );
                  const pointString = points
                    .map(({ x, y }) => `${x},${y}`)
                    .join(" ");

                  return (
                    <g key={key}>
                      {points.length > 1 && (
                        <polyline
                          className="admin-activity-line"
                          points={pointString}
                          stroke={color}
                        />
                      )}
                      {points.map(({ x, y }, index) => (
                        <circle
                          className="admin-activity-point"
                          key={activity[index].date}
                          cx={x}
                          cy={y}
                          r="4"
                          fill={color}
                        >
                          <title>
                            {formatDay(activity[index].date)}:{" "}
                            {activity[index][key]} {label.toLowerCase()}
                          </title>
                        </circle>
                      ))}
                    </g>
                  );
                }
              )}
            </svg>
          </div>

          <details className="admin-activity-data">
            <summary>View daily numbers</summary>
            <div className="admin-activity-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    {SERIES.map(({ key, label }) => (
                      <th scope="col" key={key}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activity.map((day) => (
                    <tr key={day.date}>
                      <th scope="row">{formatDay(day.date)}</th>
                      {SERIES.map(({ key }) => (
                        <td key={key}>
                          {new Intl.NumberFormat().format(
                            Number(day[key]) || 0
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
