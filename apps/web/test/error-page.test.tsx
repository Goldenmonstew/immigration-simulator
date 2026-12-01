import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import ErrorPage from '../app/error';
import { t } from '../i18n';

vi.mock('next/navigation', () => ({ usePathname: () => '/uk/game' }));
afterEach(() => vi.unstubAllGlobals());

function retryButton(error: Error, reset: () => void) {
  let retry: (() => void) | undefined;
  const find = (node: React.ReactNode) =>
    React.Children.forEach(node, (child) => {
      if (
        !React.isValidElement<{
          children?: React.ReactNode;
          onClick?: () => void;
        }>(child)
      )
        return;
      if (child.type === 'button') retry = child.props.onClick;
      find(child.props.children);
    });
  function Probe() {
    const page = ErrorPage({ error, reset });
    find(page);
    return page;
  }
  renderToStaticMarkup(<Probe />);
  return retry!;
}

test('retry reloads the page only when a lazily loaded file is missing', () => {
  const reload = vi.fn();
  const reset = vi.fn();
  vi.stubGlobal('window', { location: { reload } });
  const missing = Object.assign(new Error('Failed to load chunk'), {
    name: 'ChunkLoadError',
  });
  retryButton(missing, reset)();
  expect(reload).toHaveBeenCalledOnce();
  expect(reset).not.toHaveBeenCalled();
  // Other errors keep in-memory state, such as a draft storage refused.
  retryButton(new Error('render failed'), reset)();
  expect(reset).toHaveBeenCalledOnce();
  expect(reload).toHaveBeenCalledOnce();
});

test('the pre-filled issue names the error type, never the error text', () => {
  vi.stubGlobal('navigator', { userAgent: 'test-browser' });
  const html = renderToStaticMarkup(
    <ErrorPage
      error={
        new TypeError(
          'Minified React error #418; Alice Smith, alice@example.com',
        )
      }
      reset={() => {}}
    />,
  );
  const href = /href="(https:\/\/github\.com[^"]+)"/.exec(html)?.[1] ?? '';
  const params = new URL(href.replaceAll('&amp;', '&')).searchParams;
  expect(params.get('title')).toBe('[error] /uk/game: TypeError react#418');
  expect(params.get('body')).toBe(
    'page: /uk/game\nerror: TypeError react#418\nversion: dev',
  );
  expect(href).not.toMatch(/Alice|alice|Minified/);
  expect(t('error.privacy')).not.toContain('错误信息');
  expect(t('error.privacy', 'en')).not.toContain('error message');
});

test('the automatic report from the error page leaves out the digest', async () => {
  vi.resetModules();
  const reportError = vi.fn();
  vi.doMock('../lib/report', async (original) => ({
    ...(await original<typeof import('../lib/report')>()),
    reportError,
  }));
  vi.doMock('react', async (original) => ({
    ...(await original<typeof import('react')>()),
    useEffect: (effect: () => void) => effect(),
  }));
  const { default: Page } = await import('../app/error');
  const error = Object.assign(new Error('x'), { digest: '1234567890' });
  renderToStaticMarkup(<Page error={error} reset={() => {}} />);
  expect(reportError).toHaveBeenCalledWith('boundary', error);
  vi.doUnmock('../lib/report');
  vi.doUnmock('react');
});
