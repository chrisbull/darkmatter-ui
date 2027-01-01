# 0013. Share dashboard interactions, not business logic

**Context.** Metric selection, point inspection and column sorting need the same keyboard and screen reader behavior across apps. How an app calculates a metric or orders records varies.

**Decision.** Build `MetricCard` on `Stat`, put a button inside `SortableHeader` and leave `Table` unchanged. Hosts pass selection, formatting, ordered samples and sorted rows. `TimeSeriesChart` draws equal intervals and an optional paired comparison on one SVG scale. Missing values break lines. Hiding the comparison never rescales the current series. The same points supply a table.

**Alternatives.** App-specific charts would duplicate interaction and gap handling. A plotting dependency would add runtime weight and another theme layer for a single chart type.

**Consequences.** Hosts must supply every interval, including unknowns. Irregular time axes, aggregation and business-specific comparisons are outside this control.
