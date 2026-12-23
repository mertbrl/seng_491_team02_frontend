import React, { useEffect, useState } from 'react';
import { EuiSpacer, EuiTab, EuiTabs } from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import type { Incident } from '../../common/types';
import type { IncidentsState } from '../hooks/useIncidents';
import { AlertList } from './AlertList';
import { IncidentChatBox } from './IncidentChatBox';
import { IncidentReport } from './IncidentReport';

interface Props {
  core: CoreStart;
  incident: Incident;
  state: IncidentsState;
  compact?: boolean;
}

export const IncidentTabs: React.FC<Props> = ({ core, incident, state, compact }) => {
  const [tab, setTab] = useState<'report' | 'alerts' | 'chat'>('report');
  useEffect(() => setTab('report'), [incident.id]);
  return (
    <div>
      <EuiTabs size="s">
        <EuiTab isSelected={tab === 'report'} onClick={() => setTab('report')}>
          Değerlendirme
        </EuiTab>
        <EuiTab isSelected={tab === 'alerts'} onClick={() => setTab('alerts')}>
          Alarmlar ({incident.rawAlertCount})
        </EuiTab>
        <EuiTab isSelected={tab === 'chat'} onClick={() => setTab('chat')}>
          AI&apos;ya sor
        </EuiTab>
      </EuiTabs>
      <EuiSpacer size="m" />
      {tab === 'report' && <IncidentReport incident={incident} state={state} compact={compact} />}
      {tab === 'alerts' && <AlertList core={core} incident={incident} />}
      {tab === 'chat' && <IncidentChatBox core={core} incident={incident} compact={compact} />}
    </div>
  );
};
