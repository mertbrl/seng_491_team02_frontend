import React from 'react';
import { EuiCallOut, EuiSpacer, EuiSwitch, EuiText } from '@elastic/eui';
import type { IncidentsState } from '../hooks/useIncidents';

/** On/off switch and what it has cost today. */
export const AutomationSwitch: React.FC<{ state: IncidentsState }> = ({ state }) => {
  const a = state.automation;
  if (!a) {
    return null;
  }
  return (
    <div>
      <EuiSwitch
        compressed={true}
        label="Otomatik inceleme"
        checked={a.enabled}
        onChange={() => void state.setAutomatic(!a.enabled)}
      />
      <EuiText size="xs" color="subdued">
        Bugün {a.autoInvestigations}/{a.dailyLimit} otomatik inceleme · {a.llmCalls} LLM çağrısı
        {a.llmCostUsd > 0 && ` · $${a.llmCostUsd.toFixed(3)}`}
      </EuiText>
    </div>
  );
};

/** Anything that keeps new incidents from being investigated; silent when all is well. */
export const AutomationNotice: React.FC<{ state: IncidentsState }> = ({ state }) => {
  const a = state.automation;
  const text =
    state.error ||
    (a?.lastError
      ? `Son inceleme yapılamadı, birkaç dakika sonra yeniden denenecek: ${a.lastError}`
      : a?.enabled && a.limitReached
        ? 'Günlük otomatik inceleme sınırına ulaşıldı. Olayları tek tek inceletebilirsin.'
        : null);
  if (!text) {
    return null;
  }
  return (
    <React.Fragment>
      <EuiCallOut
        title={text}
        size="s"
        iconType="alert"
        color={state.error ? 'danger' : 'warning'}
      />
      <EuiSpacer size="m" />
    </React.Fragment>
  );
};
