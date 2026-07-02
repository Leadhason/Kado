"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { getAnalyticsData, AnalyticsStats, TrendPoint, ConceptStrengthCounts, SubjectMasteryProgress, HistoricalSession } from "@/app/actions/analytics";

interface SubjectItem {
  id: string;
  name: string;
}

interface AnalyticsClientProps {
  initialStats: AnalyticsStats;
  initialTrend: TrendPoint[];
  initialStrength: ConceptStrengthCounts;
  initialSubjectMastery: SubjectMasteryProgress[];
  initialSessions: HistoricalSession[];
}

// Format relative date for session history
function formatSessionDate(dateInput: Date | string) {
  const date = new Date(dateInput);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  }) + ", " + date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function AnalyticsClient({
  initialStats,
  initialTrend,
  initialStrength,
  initialSubjectMastery,
  initialSessions,
}: AnalyticsClientProps) {
  const [timeRange, setTimeRange] = useState("7days");
  const [stats, setStats] = useState<AnalyticsStats>(initialStats);
  const [trend, setTrend] = useState<TrendPoint[]>(initialTrend);
  const [strength, setStrength] = useState<ConceptStrengthCounts>(initialStrength);
  const [subjectMastery, setSubjectMastery] = useState<SubjectMasteryProgress[]>(initialSubjectMastery);
  const [sessions, setSessions] = useState<HistoricalSession[]>(initialSessions);

  const [isPending, startTransition] = useTransition();

  // Handle time range change
  const handleRangeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setTimeRange(value);

    startTransition(async () => {
      try {
        const res = await getAnalyticsData(value);
        if (res.success) {
          setStats(res.stats);
          setTrend(res.trend);
          setStrength(res.strength);
          setSubjectMastery(res.subjectMastery);
          setSessions(res.sessions);
        }
      } catch (err) {
        console.error(err);
      }
    });
  };

  const isNewUser = stats.overallMastery === null && sessions.length === 0;

  // Build SVG Path for the Trend Line Chart
  const buildTrendSvgPath = () => {
    if (trend.length === 0) return { linePath: "", areaPath: "" };
    
    const width = 400;
    const height = 90;
    const paddingLeft = 30;
    const paddingRight = 30;
    const paddingTop = 15;
    const paddingBottom = 15;
    
    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;
    
    // Map points to SVG coordinates
    const points = trend.map((pt, idx) => {
      const x = paddingLeft + (idx / (trend.length - 1)) * chartWidth;
      // y increases downwards, so 100% mastery is at paddingTop, 0% is at height - paddingBottom
      const y = height - paddingBottom - (pt.value / 100) * chartHeight;
      return { x, y };
    });
    
    // Construct line path (d)
    const linePath = "M " + points.map(pt => `${pt.x} ${pt.y}`).join(" L ");
    
    // Construct closed fill path for gradient
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`;
    
    return { linePath, areaPath, points };
  };

  const { linePath, areaPath, points } = buildTrendSvgPath();

  return (
    <div className="flex flex-col min-h-screen bg-[var(--base)] text-[var(--text-primary)]">
      <Navbar />

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-6 py-6 md:py-8 flex flex-col gap-6 select-none">
        
        {/* Page Header */}
        <div className="flex justify-between items-center h-[32px]">
          <h1 className="text-[16px] font-medium text-[var(--text-primary)]">
            Analytics
          </h1>
          
          <select
            value={timeRange}
            onChange={handleRangeChange}
            disabled={isPending}
            className="px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--base)] text-[var(--text-primary)] text-[13px] outline-none focus:border-[var(--text-primary)] cursor-pointer"
          >
            <option value="7days">Last 7 days</option>
            <option value="30days">Last 30 days</option>
            <option value="alltime">All time</option>
          </select>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {/* Stat: Overall Mastery */}
          <div 
            className={`bg-[var(--surface)] rounded-[10px] p-3.5 flex flex-col justify-between min-h-[76px] text-left ${
              stats.overallMastery === null ? "opacity-50" : ""
            }`}
          >
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
              Overall Mastery
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-[20px] font-medium leading-none font-numeric tabular-nums">
                {stats.overallMastery !== null ? `${stats.overallMastery}%` : "—"}
              </span>
              {stats.overallMastery !== null && stats.masteryDelta !== null && (
                <span className="text-[11px] font-medium text-[var(--success)]">
                  ↑{stats.masteryDelta}%
                </span>
              )}
            </div>
          </div>

          {/* Stat: Study Time */}
          <div 
            className={`bg-[var(--surface)] rounded-[10px] p-3.5 flex flex-col justify-between min-h-[76px] text-left ${
              stats.studyTimeHours === 0 ? "opacity-50" : ""
            }`}
          >
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
              Study Time
            </span>
            <span className="text-[20px] font-medium leading-none mt-2 font-numeric tabular-nums">
              {stats.studyTimeHours > 0 ? `${stats.studyTimeHours} hr` : "—"}
            </span>
          </div>

          {/* Stat: Concepts Reviewed */}
          <div 
            className={`bg-[var(--surface)] rounded-[10px] p-3.5 flex flex-col justify-between min-h-[76px] text-left ${
              stats.conceptsReviewedCount === 0 ? "opacity-50" : ""
            }`}
          >
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
              Concepts Reviewed
            </span>
            <span className="text-[20px] font-medium leading-none mt-2 font-numeric tabular-nums">
              {stats.totalConceptsCount > 0 ? `${stats.conceptsReviewedCount}/${stats.totalConceptsCount}` : "—"}
            </span>
          </div>

          {/* Stat: Study Streak */}
          <div 
            className={`bg-[var(--surface)] rounded-[10px] p-3.5 flex flex-col justify-between min-h-[76px] text-left ${
              stats.streakDays === 0 ? "opacity-50" : ""
            }`}
          >
            <span className="text-[10px] font-medium text-[var(--text-faint)] uppercase tracking-[0.07em]">
              Study Streak
            </span>
            <span className="text-[20px] font-medium leading-none mt-2 font-numeric tabular-nums">
              {stats.streakDays > 0 ? `${stats.streakDays} day${stats.streakDays > 1 ? "s" : ""}` : "—"}
            </span>
          </div>
        </div>

        {/* Dynamic Rows */}
        {isNewUser ? (
          /* Empty State for New Users */
          <div className="border border-dashed border-[var(--border-strong)] rounded-xl p-8 flex flex-col items-center justify-center text-center my-4">
            <div className="w-11 h-11 rounded-full bg-[var(--surface)] flex items-center justify-center mb-4 text-[var(--accent)]">
              <i className="ti ti-chart-bar text-[20px]"></i>
            </div>
            <h3 className="text-[14px] font-medium text-[var(--text-primary)] mb-1">
              No data yet
            </h3>
            <p className="text-[13px] text-[var(--text-muted)] max-w-[280px] leading-[1.6]">
              Complete your first study session to compile graphs, concept strength logs, and subject mastery cards.
            </p>
          </div>
        ) : (
          <>
            {/* Row 2: Mastery Trend + Concept Strength */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch">
              
              {/* Mastery Trend Card (flex: 1.6) */}
              <div className="flex-[1.6] bg-[var(--surface)] rounded-[10px] p-4 flex flex-col gap-4 text-left justify-between min-h-[220px]">
                <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                  Mastery trend
                </h3>
                
                {/* SVG Trend Line Chart */}
                <div className="w-full flex-1 flex flex-col justify-center">
                  <svg 
                    viewBox="0 0 400 100" 
                    className="w-full h-[120px] overflow-visible"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal background helper grid lines */}
                    <line x1="20" y1="15" x2="380" y2="15" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="20" y1="45" x2="380" y2="45" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="20" y1="75" x2="380" y2="75" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />

                    {/* Gradient Area under the line */}
                    {areaPath && (
                      <path d={areaPath} fill="url(#chartGradient)" />
                    )}

                    {/* Line Chart path */}
                    {linePath && (
                      <path 
                        d={linePath} 
                        fill="none" 
                        stroke="var(--accent)" 
                        strokeWidth="1.5" 
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Points on the line */}
                    {points && points.map((pt, idx) => (
                      <g key={idx}>
                        <circle 
                          cx={pt.x} 
                          cy={pt.y} 
                          r="2.5" 
                          fill="var(--base)" 
                          stroke="var(--accent)" 
                          strokeWidth="1" 
                        />
                        {/* Final point label */}
                        {idx === points.length - 1 && (
                          <text
                            x={pt.x}
                            y={pt.y - 8}
                            textAnchor="middle"
                            className="fill-[var(--text-primary)] text-[9px] font-semibold font-numeric tabular-nums"
                          >
                            {trend[idx].value}%
                          </text>
                        )}
                      </g>
                    ))}
                  </svg>

                  {/* X Axis Labels */}
                  <div className="flex justify-between px-6 text-[10px] text-[var(--text-faint)] font-medium mt-1 font-numeric">
                    {trend.map((pt, idx) => (
                      <span key={idx}>{pt.label}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Concept Strength Card (flex: 1) */}
              <div className="flex-1 bg-[var(--surface)] rounded-[10px] p-4 flex flex-col gap-4 text-left justify-between min-h-[220px]">
                <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                  Concept strength
                </h3>

                <div className="flex flex-col gap-3.5">
                  {/* Row: Strong */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-[var(--text-secondary)]">Strong</span>
                      <span className="text-[var(--text-muted)] font-numeric tabular-nums">{strength.strong}</span>
                    </div>
                    <div className="h-[6px] bg-[var(--border)] rounded-[3px] overflow-hidden">
                      <div 
                        className="h-full bg-[var(--success)] transition-all duration-300"
                        style={{ width: `${stats.totalConceptsCount > 0 ? (strength.strong / stats.totalConceptsCount) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Row: Partial */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-[var(--text-secondary)]">Partial</span>
                      <span className="text-[var(--text-muted)] font-numeric tabular-nums">{strength.partial}</span>
                    </div>
                    <div className="h-[6px] bg-[var(--border)] rounded-[3px] overflow-hidden">
                      <div 
                        className="h-full bg-[var(--warning)] transition-all duration-300"
                        style={{ width: `${stats.totalConceptsCount > 0 ? (strength.partial / stats.totalConceptsCount) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Row: Weak */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-[var(--text-secondary)]">Weak</span>
                      <span className="text-[var(--text-muted)] font-numeric tabular-nums">{strength.weak}</span>
                    </div>
                    <div className="h-[6px] bg-[var(--border)] rounded-[3px] overflow-hidden">
                      <div 
                        className="h-full bg-[var(--danger)] transition-all duration-300"
                        style={{ width: `${stats.totalConceptsCount > 0 ? (strength.weak / stats.totalConceptsCount) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Row: Unreviewed */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-[var(--text-secondary)]">Unreviewed</span>
                      <span className="text-[var(--text-muted)] font-numeric tabular-nums">{strength.unreviewed}</span>
                    </div>
                    <div className="h-[6px] bg-[var(--border)] rounded-[3px] overflow-hidden">
                      <div 
                        className="h-full bg-[var(--border-strong)] transition-all duration-300"
                        style={{ width: `${stats.totalConceptsCount > 0 ? (strength.unreviewed / stats.totalConceptsCount) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 3: Mastery by Subject + Session History */}
            <div className="flex flex-col md:flex-row gap-3 items-stretch">
              
              {/* Mastery by Subject (flex: 1) */}
              <div className="flex-1 bg-[var(--surface)] rounded-[10px] p-4 flex flex-col gap-4 text-left">
                <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                  Mastery by subject
                </h3>

                <div className="flex flex-col gap-3.5">
                  {subjectMastery.length > 0 ? (
                    subjectMastery.map((subj) => (
                      <div key={subj.id} className="flex flex-col gap-1.5">
                        <div className="flex justify-between text-[11px] font-medium">
                          <span className="text-[var(--text-secondary)]">{subj.name}</span>
                          <span className="text-[var(--text-muted)] font-numeric tabular-nums">{subj.progress}%</span>
                        </div>
                        <div className="h-[6px] bg-[var(--border)] rounded-[3px] overflow-hidden">
                          <div 
                            className="h-full bg-[var(--accent)] transition-all duration-300"
                            style={{ width: `${subj.progress}%` }}
                          ></div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-[12px] text-[var(--text-muted)] italic">No active subjects recorded.</p>
                  )}
                </div>
              </div>

              {/* Session History (flex: 1) */}
              <div className="flex-1 bg-[var(--surface)] rounded-[10px] p-4 flex flex-col gap-4 text-left">
                <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                  Session history
                </h3>

                <div className="flex flex-col">
                  {sessions.length === 0 ? (
                    <p className="text-[12px] text-[var(--text-muted)] italic">
                      No study sessions completed yet.
                    </p>
                  ) : (
                    sessions.map((session) => (
                      <div 
                        key={session.id}
                        className="flex items-center justify-between py-2.5 border-b border-[var(--border)] text-[12px] last:border-b-0"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-medium text-[var(--text-primary)]">
                            {session.type}
                          </span>
                          <span className="text-[10px] text-[var(--text-faint)] truncate max-w-[180px]">
                            {session.subjectName} · {formatSessionDate(session.timestamp)}
                          </span>
                        </div>
                        <span className="text-[11px] text-[var(--text-muted)] shrink-0 font-numeric tabular-nums">
                          {session.durationMinutes} min
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </>
        )}

      </main>
    </div>
  );
}
