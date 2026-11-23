import { useT } from '@/i18n';
import { apiCallOf, camel, type ProposalRow } from '@/lib/proposal';

/** Console labels for records, fields and statuses, falling back to the raw name. */
export function useLabels() {
  const { t, label, lang } = useT();
  return {
    t,
    lang,
    entity: (name: string) => label(`entity.${name}`) ?? name.replace(/_/g, ' '),
    field: (path: string) => (path === 'lines' ? t('appr.lines') : label(`col.${camel(path)}`)),
    status: (value: string) => label(`status.${value}`) ?? value.replace(/_/g, ' '),
    op: (op: string) => (op === 'create' || op === 'update' || op === 'transition' || op === 'call' ? t(`appr.op.${op}`) : op),
    /** The card's headline: an API call's summary, else the record type. */
    title: (proposal: ProposalRow) => apiCallOf(proposal)?.summary || (label(`entity.${proposal.entity}`) ?? proposal.entity.replace(/_/g, ' ')),
  };
}

export const OP_TONE: Record<string, 'accent' | 'info' | 'warn' | 'default'> = { create: 'accent', update: 'info', transition: 'warn', call: 'default' };
