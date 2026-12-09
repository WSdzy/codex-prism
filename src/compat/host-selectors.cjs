'use strict';

// Codex Desktop UI Selector Contracts (L0 pure module, 0 side effects).
// Verified against OpenAI Codex Desktop 26.1201+ (Owl / Chromium 158, app://-/index.html).

const CONTRACT_TIERS = Object.freeze({
  CRITICAL: 'critical',
  MAJOR: 'major',
  OPTIONAL: 'optional',
});

function mkContract(id, tier, scope, primary, fallback, structural) {
  return Object.freeze({
    id,
    tier,
    scope,
    primary: Object.freeze({ selector: primary[0], description: primary[1] }),
    fallback: Object.freeze({ selector: fallback[0], description: fallback[1] }),
    structural: Object.freeze({ selector: structural[0], description: structural[1], fragile: true }),
  });
}

const HOST_SELECTOR_CONTRACTS = Object.freeze([
  mkContract(
    'appRoot',
    CONTRACT_TIERS.CRITICAL,
    'shell',
    ['html[data-codex-window-type]', 'Codex root html window-type marker'],
    ['html[data-theme]', 'Codex root theme marker'],
    ['#root', 'React root container']
  ),
  mkContract(
    'mainSurface',
    CONTRACT_TIERS.CRITICAL,
    'shell',
    ['main.bg-surface, main', 'Primary main application surface'],
    ['[role="main"]', 'ARIA main landmark'],
    ['#root > div main', 'Structural main descendant']
  ),
  mkContract(
    'sidebarNav',
    CONTRACT_TIERS.CRITICAL,
    'shell',
    ['nav[role="navigation"]', 'Sidebar primary navigation container'],
    ['[data-app-action-sidebar-scroll]', 'Sidebar scroll host'],
    ['aside, nav', 'Structural navigation element']
  ),
  mkContract(
    'sidebarScroll',
    CONTRACT_TIERS.MAJOR,
    'shell',
    ['[data-app-action-sidebar-scroll]', 'Sidebar thread list scroll viewport'],
    ['nav[role="navigation"] .overflow-y-auto', 'Sidebar vertical scroll container'],
    ['nav > div', 'Sidebar inner container']
  ),
  mkContract(
    'sidebarThreadRow',
    CONTRACT_TIERS.MAJOR,
    'sidebar',
    ['[data-app-action-sidebar-thread-row]', 'Sidebar conversation thread row'],
    ['[data-thread-title-trigger], [data-interactive-row-button]', 'Sidebar interactive thread button'],
    ['nav [role="listitem"]', 'Sidebar listitem fallback']
  ),
  mkContract(
    'sidebarActiveThread',
    CONTRACT_TIERS.OPTIONAL,
    'sidebar',
    ['[data-app-action-sidebar-thread-selected="true"], [data-app-action-sidebar-thread-active="true"]', 'Selected or active thread row'],
    ['[data-app-action-sidebar-thread-row][aria-current="page"]', 'ARIA current thread row'],
    ['nav [data-state="active"]', 'Generic active row state']
  ),
  mkContract(
    'timelineScroll',
    CONTRACT_TIERS.MAJOR,
    'conversation',
    ['[data-app-action-timeline-scroll], [data-pip-anchor-host="codex-main-thread"]', 'Conversation timeline scroll container'],
    ['.thread-scroll-container, [data-mcp-app-scroll-host="true"]', 'Thread scroll host class/attribute'],
    ['main [role="region"]', 'Conversation ARIA region']
  ),
  mkContract(
    'conversationTurn',
    CONTRACT_TIERS.OPTIONAL,
    'conversation',
    ['[data-conversation-role], [data-history-message-id]', 'Conversation message turn node'],
    ['[data-transcript-key]', 'Transcript item node'],
    ['.thread-scroll-container article', 'Article structural fallback']
  ),
  mkContract(
    'composerSurface',
    CONTRACT_TIERS.OPTIONAL,
    'conversation',
    ['[class*="ComposerLayoutRoot"], [data-testid*="composer"]', 'Composer layout root'],
    ['main [contenteditable="true"], main textarea, main [role="textbox"]', 'Editable composer input'],
    ['main footer', 'Main footer fallback']
  ),
  mkContract(
    'menuOverlay',
    CONTRACT_TIERS.OPTIONAL,
    'overlay',
    ['[data-native-menu-surface], [role="menu"]', 'Floating menu or popover surface'],
    ['[role="dialog"], [role="tooltip"]', 'Dialog or tooltip overlay'],
    ['body > div[data-overlay-owner]', 'Top-level overlay container']
  ),
]);

function buildLiveProbeExpression() {
  const serialized = JSON.stringify(HOST_SELECTOR_CONTRACTS);
  return `(() => {
    const contracts = ${serialized};
    const results = [];
    let brokenCritical = 0;
    for (const c of contracts) {
      const pCount = document.querySelectorAll(c.primary.selector).length;
      const fCount = pCount ? 0 : document.querySelectorAll(c.fallback.selector).length;
      const sCount = pCount || fCount ? 0 : document.querySelectorAll(c.structural.selector).length;
      const status = pCount > 0 ? 'OK' : (fCount > 0 || sCount > 0) ? 'FALLBACK_ONLY' : (c.tier === 'critical' ? 'BROKEN_CRITICAL' : 'MISSING_OPTIONAL');
      if (status === 'BROKEN_CRITICAL') brokenCritical++;
      results.push({ id: c.id, tier: c.tier, status, counts: { primary: pCount, fallback: fCount, structural: sCount } });
    }
    return {
      href: location.href,
      theme: document.documentElement.getAttribute('data-theme') || 'unknown',
      preset: document.documentElement.getAttribute('data-appearance-preset') || 'default',
      brokenCritical,
      results
    };
  })()`;
}

module.exports = {
  CONTRACT_TIERS,
  HOST_SELECTOR_CONTRACTS,
  buildLiveProbeExpression,
};
