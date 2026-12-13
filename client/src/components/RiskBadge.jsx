import { getRiskBadgeClass } from '../utils/formatters';

export const RiskBadge = ({ category, score }) => (
  <span className={`badge ${getRiskBadgeClass(category)}`}>
    <span>{category} Risk</span>
    {score !== undefined && <span>• {score}/100</span>}
  </span>
);
