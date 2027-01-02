// Display names are independent of the title text and heading IDs.
export const extensions = {
  'zero-database': 'Zero Database',
  'zero-ultraft': 'Zero Ultraft',
  'zero-particle': 'Zero Particle',
};

export function extensionLabel(id, locale, advanced = false) {
  const name = extensions[id];
  if (locale === 'zh-CN') return `${advanced ? '进阶规则' : ''}需安装 ${name}`;
  return `${advanced ? 'Advanced rules require' : 'Requires'} ${name}`;
}
