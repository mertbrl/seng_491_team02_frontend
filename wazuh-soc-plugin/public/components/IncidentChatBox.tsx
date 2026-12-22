import React, { useCallback, useEffect, useState } from 'react';
import {
  EuiBadge,
  EuiButton,
  EuiFieldText,
  EuiFlexGroup,
  EuiFlexItem,
  EuiLoadingSpinner,
  EuiPanel,
  EuiSpacer,
  EuiText,
} from '@elastic/eui';
import type { CoreStart } from '../../../src/core/public';
import type { ChatMessage, Incident } from '../../common/types';

interface IncidentChatBoxProps {
  core: CoreStart;
  incident: Incident;
  compact?: boolean;
}

const QUICK_PROMPTS = [
  'Neden TP/FP sayıldı?',
  'Şimdi ne yapmalıyım?',
  'Hangi varlıklar etkilendi?',
  'Özet rapor çıkar',
];

export const IncidentChatBox: React.FC<IncidentChatBoxProps> = ({
  core,
  incident,
  compact = false,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        content: `${incident.id} (${incident.title}) incelendi. Bu olayla ilgili soru sorabilir veya aşağıdaki hızlı sorulardan birine tıklayabilirsin.`,
        citedDocIds: incident.evidence.map((e) => e.docId),
      },
    ]);
    setInput('');
  }, [incident.id, incident.title, incident.evidence]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || sending) {
        return;
      }
      const userMsg: ChatMessage = { role: 'user', content: trimmed };
      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInput('');
      setSending(true);
      try {
        const res = await core.http.post<{
          reply: string;
          citedDocIds?: string[];
          mode?: string;
          timestamp?: string;
        }>(`/api/soc_investigations/incidents/${encodeURIComponent(incident.id)}/chat`, {
          body: JSON.stringify({
            message: trimmed,
            history: nextHistory.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: res.reply,
            citedDocIds: res.citedDocIds,
            mode: res.mode,
            timestamp: res.timestamp,
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `Yanıt alınamadı: ${String(err)}`,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [core.http, incident.id, messages, sending],
  );

  return (
    <div>
      <EuiFlexGroup gutterSize="xs" wrap={true} responsive={false}>
        {QUICK_PROMPTS.map((q) => (
          <EuiFlexItem key={q} grow={false}>
            <EuiButton
              size="s"
              color="text"
              disabled={sending}
              onClick={() => void sendMessage(q)}
            >
              {q}
            </EuiButton>
          </EuiFlexItem>
        ))}
      </EuiFlexGroup>

      <EuiSpacer size="s" />

      <div
        style={{
          maxHeight: compact ? '260px' : '380px',
          overflowY: 'auto',
          padding: '8px',
          backgroundColor: '#F5F7FA',
          borderRadius: '6px',
          border: '1px solid #E3E7EE',
        }}
      >
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                justifyContent: isUser ? 'flex-end' : 'flex-start',
                marginBottom: '8px',
              }}
            >
              <EuiPanel
                paddingSize="s"
                hasShadow={false}
                hasBorder={true}
                style={{
                  maxWidth: '88%',
                  backgroundColor: isUser ? '#E6F2FB' : '#FFFFFF',
                }}
              >
                <EuiText size="xs" color="subdued">
                  <strong>{isUser ? 'Analist' : 'SOC AI Asistanı'}</strong>
                  {!isUser && msg.mode && (
                    <span>
                      {' '}
                      ·{' '}
                      {msg.mode === 'llm'
                        ? 'Canlı LLM API'
                        : msg.mode === 'ollama'
                          ? 'Ollama LLM'
                          : 'Kanıt Tabanlı Önizleme'}
                    </span>
                  )}
                </EuiText>
                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    fontSize: '13px',
                    marginTop: '4px',
                    lineHeight: 1.45,
                  }}
                >
                  {msg.content}
                </div>
                {!isUser && msg.citedDocIds && msg.citedDocIds.length > 0 && (
                  <div style={{ marginTop: '6px' }}>
                    <EuiBadge color="hollow">
                      Kanıt: {msg.citedDocIds.slice(0, 3).join(', ')}
                    </EuiBadge>
                  </div>
                )}
              </EuiPanel>
            </div>
          );
        })}
        {sending && (
          <div style={{ padding: '4px 8px' }}>
            <EuiLoadingSpinner size="m" />
          </div>
        )}
      </div>

      <EuiSpacer size="s" />

      <EuiFlexGroup gutterSize="s" responsive={false}>
        <EuiFlexItem grow={true}>
          <EuiFieldText
            fullWidth={true}
            compressed={compact}
            placeholder="Bu incident hakkında soru sor... (örn. Hangi IP'yi engellemeliyim?)"
            value={input}
            disabled={sending}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setInput(e.target.value)
            }
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
          />
        </EuiFlexItem>
        <EuiFlexItem grow={false}>
          <EuiButton
            fill={true}
            size={compact ? 's' : 'm'}
            isLoading={sending}
            onClick={() => void sendMessage(input)}
          >
            Gönder
          </EuiButton>
        </EuiFlexItem>
      </EuiFlexGroup>
    </div>
  );
};
