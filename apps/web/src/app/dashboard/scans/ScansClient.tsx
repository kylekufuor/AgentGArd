"use client";

import { useState, useCallback, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ScanFilters } from "@/components/scans/ScanFilters";
import { ScanTable } from "@/components/scans/ScanTable";
import { ScanFeed } from "@/components/scans/ScanFeed";
import { ScanDetailDrawer } from "@/components/scans/ScanDetailDrawer";
import { ShareImageTemplate, useShareImage } from "@/components/scans/ShareImage";
import type { ScanRow, Verdict, DateRange, ViewMode } from "@/components/scans/types";

type Props = {
  initialScans: ScanRow[];
  initialTotal: number;
  initialFlaggedCount: number;
  initialSafeCount: number;
};

export function ScansClient({ initialScans, initialTotal, initialFlaggedCount, initialSafeCount }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [verdict, setVerdict] = useState<Verdict>((searchParams.get("verdict") as Verdict) ?? "all");
  const [range, setRange] = useState<DateRange>((searchParams.get("range") as DateRange) ?? "7days");
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [view, setView] = useState<ViewMode>("table");
  const [page, setPage] = useState(1);

  const [scans, setScans] = useState(initialScans);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(Math.ceil(initialTotal / 25));
  const [flaggedCount, setFlaggedCount] = useState(initialFlaggedCount);
  const [safeCount, setSafeCount] = useState(initialSafeCount);

  const [selectedScan, setSelectedScan] = useState<ScanRow | null>(null);
  const [shareScan, setShareScan] = useState<ScanRow | null>(null);
  const { ref: shareRef, generate: generateImage } = useShareImage();

  const fetchScans = useCallback(async (v: Verdict, r: DateRange, s: string, p: number) => {
    const params = new URLSearchParams();
    if (v !== "all") params.set("verdict", v);
    params.set("range", r);
    if (s) params.set("search", s);
    params.set("page", String(p));
    params.set("limit", "25");

    const res = await fetch(`/api/scans?${params}`);
    if (!res.ok) return;
    const data = await res.json();
    setScans(data.scans);
    setTotal(data.total);
    setTotalPages(data.totalPages);

    // Update counts
    const countParams = new URLSearchParams();
    countParams.set("range", r);
    if (s) countParams.set("search", s);

    const [fRes, sRes] = await Promise.all([
      fetch(`/api/scans?${countParams}&verdict=flagged&limit=1`),
      fetch(`/api/scans?${countParams}&verdict=safe&limit=1`),
    ]);
    if (fRes.ok) { const d = await fRes.json(); setFlaggedCount(d.total); }
    if (sRes.ok) { const d = await sRes.json(); setSafeCount(d.total); }
  }, []);

  const updateUrl = useCallback((v: Verdict, r: DateRange, s: string) => {
    const params = new URLSearchParams();
    if (v !== "all") params.set("verdict", v);
    if (r !== "7days") params.set("range", r);
    if (s) params.set("search", s);
    const qs = params.toString();
    router.push(`/dashboard/scans${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [router]);

  useEffect(() => {
    const scanParam = searchParams.get("scan");
    if (scanParam) {
      const found = scans.find((s) => s.id === scanParam);
      if (found) setSelectedScan(found);
    }
  }, [searchParams, scans]);

  function handleVerdictChange(v: Verdict) {
    setVerdict(v);
    setPage(1);
    updateUrl(v, range, search);
    fetchScans(v, range, search, 1);
  }
  function handleRangeChange(r: DateRange) {
    setRange(r);
    setPage(1);
    updateUrl(verdict, r, search);
    fetchScans(verdict, r, search, 1);
  }
  function handleSearchChange(s: string) {
    setSearch(s);
    setPage(1);
    updateUrl(verdict, range, s);
    fetchScans(verdict, range, s, 1);
  }
  function handlePageChange(p: number) {
    setPage(p);
    fetchScans(verdict, range, search, p);
  }

  async function handleExport() {
    const params = new URLSearchParams();
    if (verdict !== "all") params.set("verdict", verdict);
    params.set("range", range);
    if (search) params.set("search", search);
    params.set("format", "csv");
    const res = await fetch(`/api/scans?${params}`);
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "agentgard-scans.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleShare(scan: ScanRow) {
    setShareScan(scan);
    await new Promise((r) => setTimeout(r, 100));
    generateImage(scan);
  }

  return (
    <div style={{ maxWidth: 1100 }}>
      <ScanFilters
        verdict={verdict}
        range={range}
        search={search}
        view={view}
        totalCount={total}
        flaggedCount={flaggedCount}
        safeCount={safeCount}
        onVerdictChange={handleVerdictChange}
        onRangeChange={handleRangeChange}
        onSearchChange={handleSearchChange}
        onViewChange={setView}
        onExport={handleExport}
      />

      {view === "table" ? (
        <ScanTable
          scans={scans}
          page={page}
          totalPages={totalPages}
          total={total}
          onPageChange={handlePageChange}
          onRowClick={setSelectedScan}
          onShare={handleShare}
        />
      ) : (
        <ScanFeed
          scans={scans}
          page={page}
          totalPages={totalPages}
          total={total}
          onPageChange={handlePageChange}
          onCardClick={setSelectedScan}
          onShare={handleShare}
        />
      )}

      <ScanDetailDrawer
        scan={selectedScan}
        onClose={() => setSelectedScan(null)}
        onShare={handleShare}
      />

      <ShareImageTemplate scan={shareScan} innerRef={shareRef} />
    </div>
  );
}
