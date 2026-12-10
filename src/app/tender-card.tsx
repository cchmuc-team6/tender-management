export type Tender = {
  title: string;
  summary: string;
  category: string;
  scope: string[];
  requirements: string[];
  budget_eur: number | null;
  deadline: string | null;
  location: string | null;
  duration: string | null;
  evaluation_criteria: string[];
};

const eur = (n: number) => new Intl.NumberFormat("en-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className={`fact ${value ? "" : "missing"}`}>
      <span>{label}</span>
      <b>{value ?? "open"}</b>
    </div>
  );
}

export function TenderCard({ tender }: { tender: Tender }) {
  return (
    <div className="card">
      <span className="pill">{tender.category}</span>
      <h2>{tender.title}</h2>
      <div>{tender.summary}</div>
      <div className="facts">
        <Fact label="Budget" value={tender.budget_eur != null ? eur(tender.budget_eur) : null} />
        <Fact label="Deadline" value={tender.deadline} />
        <Fact label="Location" value={tender.location} />
        <Fact label="Duration" value={tender.duration} />
      </div>
      {tender.scope.length > 0 && (
        <>
          <h3>Scope</h3>
          <ul>{tender.scope.map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
      {tender.requirements.length > 0 && (
        <>
          <h3>Must-haves</h3>
          <ul>{tender.requirements.map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
      {tender.evaluation_criteria.length > 0 && (
        <>
          <h3>How offers are compared</h3>
          <ul>{tender.evaluation_criteria.map((s) => <li key={s}>{s}</li>)}</ul>
        </>
      )}
    </div>
  );
}
