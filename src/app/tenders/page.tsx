import { listPublished } from "@/lib/db";
import { TenderCard, type Tender } from "../tender-card";

export const dynamic = "force-dynamic";

export default function TendersPage() {
  const tenders = listPublished();
  return (
    <div className="list">
      <h1 style={{ margin: 0 }}>Published tenders</h1>
      {tenders.length === 0 && <p className="empty">Nothing published yet.</p>}
      {tenders.map((t) => (
        <div key={t.id} className="list">
          <div className="meta" style={{ color: "var(--muted)", fontSize: 13 }}>
            #{t.id} · published {t.published_at} UTC · from {t.source_files.length} document(s)
          </div>
          <TenderCard tender={t.data as Tender} />
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Invited vendors ({t.invitations.length})</h3>
            <div className="vendors">
              {t.invitations.map((i) => (
                <div key={i.vendor_id} className="vendor on" style={{ cursor: "default" }}>
                  <div>
                    <b>{i.vendor_name}</b>
                    <div>{i.reason}</div>
                  </div>
                  <div className={`score ${i.score < 70 ? "mid" : ""}`}>{i.score}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
