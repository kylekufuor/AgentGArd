// LiveStats — Framer Code Component
// Paste this into Framer → Code Components → New Component
// Fetches live stats from AgentGard API and displays animated counters.

import { useEffect, useRef, useState } from "react"
import { addPropertyControls, ControlType } from "framer"

interface Stats {
    total_scans: number
    threats_blocked: number
    avg_latency_ms: number
    agents_protected: number
}

function useCountUp(target: number, duration = 1500): number {
    const [value, setValue] = useState(0)
    const started = useRef(false)

    useEffect(() => {
        if (started.current || target === 0) return
        started.current = true
        const start = performance.now()
        const step = (now: number) => {
            const progress = Math.min((now - start) / duration, 1)
            const eased = 1 - Math.pow(1 - progress, 3)
            setValue(Math.round(eased * target))
            if (progress < 1) requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
    }, [target, duration])

    return value
}

function StatItem({
    value,
    suffix = "",
    label,
    pulse = false,
}: {
    value: number
    suffix?: string
    label: string
    pulse?: boolean
}) {
    const animated = useCountUp(value)
    return (
        <div style={{ textAlign: "center" }}>
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    fontSize: 28,
                    fontWeight: 700,
                    color: "#ffffff",
                }}
            >
                {pulse && (
                    <span
                        style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            backgroundColor: "#34d399",
                            animation: "pulse-dot 2s ease-in-out infinite",
                        }}
                    />
                )}
                {animated.toLocaleString()}
                {suffix}
            </div>
            <div
                style={{
                    fontSize: 12,
                    color: "#9ca3af",
                    marginTop: 4,
                }}
            >
                {label}
            </div>
        </div>
    )
}

export default function LiveStats(props: {
    apiUrl: string
    pollInterval: number
}) {
    const { apiUrl, pollInterval } = props
    const [stats, setStats] = useState<Stats | null>(null)
    const lastKnown = useRef<Stats | null>(null)

    useEffect(() => {
        const fetchStats = () =>
            fetch(`${apiUrl}/v1/stats`)
                .then((r) => r.json())
                .then((r: { data: Stats }) => {
                    setStats(r.data)
                    lastKnown.current = r.data
                })
                .catch(() => {
                    // On error, keep showing last known values
                    if (lastKnown.current) setStats(lastKnown.current)
                })

        fetchStats()
        const id = setInterval(fetchStats, pollInterval * 1000)
        return () => clearInterval(id)
    }, [apiUrl, pollInterval])

    const display = stats ?? lastKnown.current

    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 24,
                padding: "24px 0",
                width: "100%",
                fontFamily:
                    "-apple-system, BlinkMacSystemFont, 'Inter', sans-serif",
            }}
        >
            <style>{`
                @keyframes pulse-dot {
                    0%, 100% { opacity: 1; }
                    50% { opacity: 0.4; }
                }
            `}</style>
            {display ? (
                <>
                    <StatItem
                        value={display.total_scans}
                        label="Scans Processed"
                        pulse
                    />
                    <StatItem
                        value={display.threats_blocked}
                        label="Threats Blocked Today"
                    />
                    <StatItem
                        value={display.avg_latency_ms}
                        suffix="ms"
                        label="Avg Scan Latency"
                    />
                    <StatItem
                        value={display.agents_protected}
                        label="Agents Protected"
                    />
                </>
            ) : (
                <>
                    {["Scans Processed", "Threats Blocked Today", "Avg Scan Latency", "Agents Protected"].map((l) => (
                        <div key={l} style={{ textAlign: "center" }}>
                            <div style={{ fontSize: 28, fontWeight: 700, color: "#ffffff" }}>---</div>
                            <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>{l}</div>
                        </div>
                    ))}
                </>
            )}
        </div>
    )
}

addPropertyControls(LiveStats, {
    apiUrl: {
        type: ControlType.String,
        title: "API URL",
        defaultValue: "https://api.agentgard.dev",
    },
    pollInterval: {
        type: ControlType.Number,
        title: "Poll Interval (s)",
        defaultValue: 10,
        min: 5,
        max: 60,
        step: 5,
    },
})
