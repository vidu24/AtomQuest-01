"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

async function downloadExport(format: "csv" | "xlsx") {
  const res = await fetch(`/api/reports/export?format=${format}`);
  if (!res.ok) throw new Error("Failed to export");

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const ext = format === "xlsx" ? "xlsx" : "csv";
  a.download = `goal_achievements_export_${new Date().toISOString().split("T")[0]}.${ext}`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  a.remove();
}

export function ExportButton() {
  const [isExporting, setIsExporting] = useState<"csv" | "xlsx" | null>(null);

  const handleExport = async (format: "csv" | "xlsx") => {
    try {
      setIsExporting(format);
      await downloadExport(format);
    } catch (e) {
      console.error(e);
      alert("Export failed");
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="flex gap-2">
      <Button
        variant="outline"
        onClick={() => handleExport("csv")}
        disabled={isExporting !== null}
      >
        <Download className="mr-2 h-4 w-4" />
        {isExporting === "csv" ? "Exporting..." : "Export CSV"}
      </Button>
      <Button
        variant="outline"
        onClick={() => handleExport("xlsx")}
        disabled={isExporting !== null}
      >
        <Download className="mr-2 h-4 w-4" />
        {isExporting === "xlsx" ? "Exporting..." : "Export Excel"}
      </Button>
    </div>
  );
}
