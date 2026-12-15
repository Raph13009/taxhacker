"use client";

import { Badge } from "@/components/ui/badge";
import { when } from "@/taxhacker/lib/format";
import { useTaxHacker } from "@/taxhacker/state/store";
import { PageTitle } from "@/taxhacker/components/ui-bits";
import { useUploadFiles } from "@/taxhacker/components/file-drop";

export function MarketplaceView() {
  const { data } = useTaxHacker();
  const upload = useUploadFiles();

  return (
    <>
      <PageTitle title="Documents">
        File upload is live in the browser session. Accounting, bank, payroll, and Stripe connectors are labelled Demo
        and serve the seed file.
      </PageTitle>
      {/* The drop itself is handled page-wide by FileDropOverlay; this zone is the visible target and the picker. */}
      <label className="th-drop">
        <input
          type="file"
          accept=".csv,.tsv,.txt,.pdf,.json,.md,.xml"
          multiple
          hidden
          onChange={(e) => {
            const files = e.target.files ? Array.from(e.target.files) : [];
            e.target.value = "";
            if (files.length) void upload(files);
          }}
        />
        Drop CSV, PDF, or text exports anywhere on the page — or click to choose
      </label>
      <div className="th-grid th-three">
        {data.connectors.map((c) => (
          <article key={c.id} className="th-card">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <strong>{c.name}</strong>
              <Badge variant={c.status === "connected" ? "success" : "warning"}>
                {c.status === "connected" ? "live upload" : "Demo"}
              </Badge>
            </div>
            <p style={{ color: "var(--th-fog)", marginBottom: 0 }}>{c.description}</p>
            <p className="th-mono" style={{ fontSize: 12, color: "var(--th-fog)" }}>
              {c.lastSync ? `Last sync ${when(c.lastSync)}` : "Not connected"}
            </p>
          </article>
        ))}
      </div>
      <section className="th-card">
        <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 550 }}>Indexed documents</h2>
        <div className="th-scroll">
        <table className="th-table">
          <thead>
            <tr>
              <th>File</th>
              <th>Source</th>
              <th>Status</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {data.documents.map((d) => (
              <tr key={d.id}>
                <td>
                  {d.name}
                  <div className="th-mono" style={{ color: "var(--th-fog)", fontSize: 12 }}>
                    {when(d.receivedAt)}
                  </div>
                </td>
                <td>{d.source}</td>
                <td>
                  <Badge variant={d.status === "gap" ? "warning" : "success"}>{d.status}</Badge>
                </td>
                <td style={{ color: "var(--th-fog)" }}>{d.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </section>
    </>
  );
}
