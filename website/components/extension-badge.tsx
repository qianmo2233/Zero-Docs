import { extensions, extensionLabel } from '@/lib/extension-labels.mjs';
import type { Locale } from '@/lib/shared';

type Props = { id?: keyof typeof extensions; locale: Locale; advanced?: boolean };

export function ExtensionBadge({ id, locale, advanced = false }: Props) {
  if (!id) return null;
  return (
    <span className="extension-label" data-extension={id} title={`dev.akinova:${id}`}>
      {extensionLabel(id, locale, advanced)}
    </span>
  );
}
