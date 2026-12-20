import { useMemo, useState } from "react";
import { CheckCircle2, Clock3, Layers, Scale, Users } from "lucide-react";
import { Panel, StatusBadge } from "./ui";
import type { Category, Competition, RegistrationCompetition } from "../types/api";
import { formatWeightRange, idOf } from "../utils/format";

export function CategoryAnalyticsGrid({
  categories,
  competitions,
  weighIns,
  isLoading = false,
  className = "",
}: {
  categories?: Category[];
  competitions?: Competition[];
  weighIns?: RegistrationCompetition[];
  isLoading?: boolean;
  className?: string;
}) {
  const [competitionFilter, setCompetitionFilter] = useState("ALL");

  const compNameMap = useMemo(() => {
    const map = new Map<string, string>();
    (competitions ?? []).forEach((c) => {
      const id = idOf(c);
      if (id) map.set(id, c.name);
    });
    return map;
  }, [competitions]);

  const { cards, uncategorizedCount } = useMemo(() => {
    const entries = weighIns ?? [];
    const filteredCategories = (categories ?? []).filter((cat) =>
      competitionFilter === "ALL" ? true : idOf(cat.competitionId) === competitionFilter,
    );

    const categoryCards = filteredCategories.map((cat) => {
      const catId = idOf(cat);
      const compId = idOf(cat.competitionId);
      const compName =
        compNameMap.get(compId) ??
        (typeof cat.competitionId === "object" && cat.competitionId ? cat.competitionId.name : "Competition");

      const matchingEntries = entries.filter((e) => idOf(e.categoryId ?? e.category) === catId);
      const validated = matchingEntries.filter((e) => e.weighInStatus === "FINALIZED").length;
      const pending = matchingEntries.length - validated;
      const confirmed = matchingEntries.filter((e) => e.status === "CONFIRMED").length;
      const weights = matchingEntries
        .map((e) => e.weighInWeight ?? e.registeredWeight)
        .filter((w): w is number => typeof w === "number" && Number.isFinite(w));
      const avgWeight = weights.length
        ? (weights.reduce((sum, w) => sum + w, 0) / weights.length).toFixed(1)
        : null;

      return {
        id: catId,
        name: cat.name,
        code: cat.code,
        compName,
        weightRange: formatWeightRange(cat),
        totalEntries: matchingEntries.length,
        confirmed,
        validated,
        pending,
        avgWeight,
      };
    });

    const uncat = entries.filter((e) => {
      if (competitionFilter !== "ALL" && idOf(e.competitionId ?? e.competition) !== competitionFilter) {
        return false;
      }
      return !idOf(e.categoryId ?? e.category);
    }).length;

    return { cards: categoryCards, uncategorizedCount: uncat };
  }, [categories, compNameMap, competitionFilter, weighIns]);

  return (
    <Panel
      title="Weighted categories & analytics"
      eyebrow="Divisions, entry counts & weigh-in validation"
      className={className}
      action={
        competitions?.length ? (
          <select
            aria-label="Filter category analytics by competition"
            value={competitionFilter}
            onChange={(e) => setCompetitionFilter(e.target.value)}
            style={{
              minHeight: 36,
              borderRadius: 8,
              border: "1px solid #34383c",
              background: "#0d0f11",
              color: "#f4efe4",
              padding: "6px 10px",
              fontSize: 12,
            }}
          >
            <option value="ALL">All competitions</option>
            {competitions.map((comp) => (
              <option key={idOf(comp)} value={idOf(comp)}>
                {comp.name}
              </option>
            ))}
          </select>
        ) : undefined
      }
    >
      {isLoading && <p className="muted">Loading category analytics…</p>}
      {!isLoading && !cards.length && uncategorizedCount === 0 && (
        <p className="muted">No weighted categories configured for this event yet.</p>
      )}
      {(cards.length > 0 || uncategorizedCount > 0) && (
        <div className="category-analytics-grid">
          {cards.map((card) => (
            <article className="category-analytics-card" key={card.id}>
              <div className="row-actions" style={{ justifyContent: "space-between", width: "100%" }}>
                <StatusBadge tone="info">{card.compName}</StatusBadge>
                <StatusBadge tone="warning">
                  <Scale size={11} aria-hidden="true" /> {card.weightRange}
                </StatusBadge>
              </div>
              <div>
                <h3>{card.name}</h3>
                <span className="muted" style={{ fontSize: 11.5 }}>
                  Code: <code>{card.code}</code>
                </span>
              </div>
              <div className="category-stat-row">
                <div>
                  <span>
                    <Users size={12} aria-hidden="true" /> Entries
                  </span>
                  <strong>{card.totalEntries}</strong>
                </div>
                <div>
                  <span>
                    <CheckCircle2 size={12} aria-hidden="true" /> Validated
                  </span>
                  <strong style={{ color: "#34d399" }}>{card.validated}</strong>
                </div>
                <div>
                  <span>
                    <Clock3 size={12} aria-hidden="true" /> Pending
                  </span>
                  <strong style={{ color: "#fbbd45" }}>{card.pending}</strong>
                </div>
              </div>
              <div className="category-card-foot">
                <span>Confirmed: {card.confirmed}</span>
                <span>{card.avgWeight ? `Avg wt: ${card.avgWeight} kg` : "No weights logged"}</span>
              </div>
            </article>
          ))}
          {uncategorizedCount > 0 && (
            <article className="category-analytics-card">
              <div className="row-actions" style={{ justifyContent: "space-between", width: "100%" }}>
                <StatusBadge tone="neutral">
                  <Layers size={11} aria-hidden="true" /> Uncategorized
                </StatusBadge>
              </div>
              <div>
                <h3>Unassigned / Open</h3>
                <span className="muted" style={{ fontSize: 11.5 }}>
                  Pending category assignment at weigh-in
                </span>
              </div>
              <div className="category-stat-row">
                <div>
                  <span>Entries</span>
                  <strong>{uncategorizedCount}</strong>
                </div>
              </div>
            </article>
          )}
        </div>
      )}
    </Panel>
  );
}
